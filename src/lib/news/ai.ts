import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { AnthropicBeta } from "@anthropic-ai/sdk/resources/beta/beta";
import { z } from "zod";
import { newsConfig } from "./config";

export type Question<T extends z.ZodType> = {
  system: string;
  prompt: string;
  schema: T;
  model?: string;
  maxTokens?: number;
  /** Simple classification that needs little thought. */
  light?: boolean;
};

/** "refused": the model declined the material. Everything else that goes wrong is thrown. */
export type Answer<T> = { kind: "ok"; data: T } | { kind: "refused" };

/** Asks the configured AI service for an answer in the shape of the schema. */
export async function askAi<T extends z.ZodType>(question: Question<T>): Promise<Answer<z.infer<T>>> {
  return newsConfig.ai.provider === "openrouter" ? askOpenRouter(question) : askClaude(question);
}

// --- OpenRouter -------------------------------------------------------------

type ChatResponse = {
  choices?: { finish_reason?: string | null; message?: { content?: string | null; refusal?: string | null } }[];
  error?: { code?: number | string; message?: string };
};

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const HINTS: Record<number, string> = {
  401: "OpenRouter не принял ключ OPENROUTER_API_KEY",
  402: "на балансе OpenRouter не хватает средств",
  429: "превышен лимит запросов OpenRouter",
};

const TIMEOUT_MS = 120_000;
const ATTEMPTS = 3;

/** JSON Schema without the keywords that strict modes of some providers reject. */
function strictSchema(schema: z.ZodType): Record<string, unknown> {
  const strip = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(strip);
    if (!node || typeof node !== "object") return node;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(node)) {
      // zod writes the safe integer range as numeric limits.
      if (key === "$schema" || ((key === "minimum" || key === "maximum") && typeof value === "number")) continue;
      out[key] = strip(value);
    }
    return out;
  };
  return strip(z.toJSONSchema(schema)) as Record<string, unknown>;
}

async function postChat(body: object): Promise<ChatResponse> {
  for (let attempt = 1; ; attempt++) {
    let failure: ApiError;
    try {
      const res = await fetch(`${newsConfig.ai.openRouterUrl}/chat/completions`, {
        method: "POST",
        headers: { authorization: `Bearer ${newsConfig.ai.openRouterKey}`, "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const data = (await res.json().catch(() => ({}))) as ChatResponse;
      // A provider's failure can also arrive inside a 200 answer.
      if (res.ok && !data.error) return data;
      const status = res.ok ? Number(data.error?.code) || 502 : res.status;
      const detail = data.error?.message ?? "";
      failure = new ApiError(status, HINTS[status] ? `${HINTS[status]} (${detail || status})` : `OpenRouter ${status}: ${detail}`);
    } catch (err) {
      failure = new ApiError(0, `OpenRouter: ${err instanceof Error ? err.message : String(err)}`);
    }
    const temporary = failure.status === 0 || failure.status === 408 || failure.status === 429 || failure.status >= 500;
    if (!temporary || attempt === ATTEMPTS) throw failure;
    await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** (attempt - 1)));
  }
}

function parseJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < start) return undefined;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

/**
 * Asks the chosen model. When it refuses the material (some models avoid
 * political topics) or is not offered any more, the other configured model answers.
 */
async function askOpenRouter<T extends z.ZodType>(q: Question<T>): Promise<Answer<z.infer<T>>> {
  const first = q.model ?? newsConfig.ai.model;
  const second = [newsConfig.ai.model, newsConfig.ai.checkModel].find((m) => m !== first);
  try {
    const answer = await askModel(q, first);
    if (answer.kind === "ok" || !second) return answer;
  } catch (err) {
    const unavailable = err instanceof ApiError && [400, 403, 404].includes(err.status);
    if (!unavailable || !second) throw err;
    console.error(`${first}: ${err.message}; asking ${second}`);
  }
  return askModel(q, second);
}

async function askModel<T extends z.ZodType>(q: Question<T>, model: string): Promise<Answer<z.infer<T>>> {
  const schema = strictSchema(q.schema);
  const request = (enforced: boolean) => ({
    model,
    max_tokens: q.maxTokens ?? 16000,
    messages: [
      { role: "system", content: enforced ? q.system : `${q.system}\n\nAnswer with one JSON object and nothing else. It must match this JSON Schema:\n${JSON.stringify(schema)}` },
      { role: "user", content: q.prompt },
    ],
    ...(newsConfig.ai.effortSet && !q.light ? { reasoning: { effort: newsConfig.ai.effort } } : {}),
    ...(enforced
      ? {
          response_format: { type: "json_schema", json_schema: { name: "answer", strict: true, schema } },
          // Without this a request may go to a provider that ignores the schema.
          provider: { require_parameters: true },
        }
      : {}),
  });

  let enforced = true;
  // The schema is not guaranteed by every provider, so each answer is checked here.
  for (let attempt = 1; ; attempt++) {
    let data: ChatResponse;
    try {
      data = await postChat(request(enforced));
    } catch (err) {
      // The model has no provider with structured output: describe the shape in words.
      if (enforced && err instanceof ApiError && (err.status === 400 || err.status === 404)) {
        enforced = false;
        data = await postChat(request(false));
      } else throw err;
    }
    const choice = data.choices?.[0];
    if (choice?.finish_reason === "content_filter" || choice?.message?.refusal) return { kind: "refused" };
    if (choice?.finish_reason === "length") throw new Error("response cut off at max_tokens");
    const parsed = q.schema.safeParse(parseJson(choice?.message?.content ?? ""));
    if (parsed.success) return { kind: "ok", data: parsed.data };
    if (attempt === 2) throw new Error("the model did not answer in the required format");
  }
}

// --- Claude API directly ----------------------------------------------------

let client: Anthropic | null = null;

/**
 * Server-side fallback re-runs a request on another model when the main one
 * declines it (safety classifiers can trip on crime or war news). Haiku has no
 * server-side fallback, so the parameter is left out for it.
 */
async function askClaude<T extends z.ZodType>(q: Question<T>): Promise<Answer<z.infer<T>>> {
  // Reads ANTHROPIC_API_KEY (or ANTHROPIC_AUTH_TOKEN) from the environment.
  client ??= new Anthropic({ maxRetries: 3, timeout: TIMEOUT_MS });
  const model = q.model ?? newsConfig.ai.model;
  const message = await client.beta.messages.parse({
    model,
    max_tokens: q.maxTokens ?? 16000,
    ...(model.startsWith("claude-haiku")
      ? {}
      : { betas: ["server-side-fallback-2026-07-01"] as AnthropicBeta[], fallbacks: "default" as const }),
    system: q.system,
    messages: [{ role: "user", content: q.prompt }],
    output_config: { effort: q.light ? "low" : newsConfig.ai.effort, format: betaZodOutputFormat(q.schema) },
  });
  if (message.stop_reason === "refusal") return { kind: "refused" };
  if (message.stop_reason === "max_tokens") throw new Error("response cut off at max_tokens");
  if (!message.parsed_output) throw new Error("no structured output in the response");
  return { kind: "ok", data: message.parsed_output as z.infer<T> };
}

export const LANGUAGE_NAMES: Record<string, string> = {
  ru: "Russian",
  kk: "Kazakh",
  en: "English",
};
