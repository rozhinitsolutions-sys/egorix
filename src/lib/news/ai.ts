import Anthropic from "@anthropic-ai/sdk";
import type { AnthropicBeta } from "@anthropic-ai/sdk/resources/beta/beta";
import type { BetaMessage } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { newsConfig } from "./config";

let client: Anthropic | null = null;

export function getClaude(): Anthropic {
  // Reads ANTHROPIC_API_KEY (or ANTHROPIC_AUTH_TOKEN) from the environment.
  client ??= new Anthropic({ maxRetries: 3, timeout: 120_000 });
  return client;
}

/**
 * Request options shared by every call: the configured model and effort, plus
 * server-side fallback, which re-runs a request on another model when the main
 * one declines it (safety classifiers can trip on crime or war news). Haiku has
 * no server-side fallback, so the parameter is left out for it.
 */
export function baseRequest(effort = newsConfig.ai.effort) {
  const model = newsConfig.ai.model;
  const supportsFallback = !model.startsWith("claude-haiku");
  return {
    model,
    max_tokens: 16000,
    ...(supportsFallback
      ? { betas: ["server-side-fallback-2026-07-01"] as AnthropicBeta[], fallbacks: "default" as const }
      : {}),
    output_config: { effort },
  };
}

export function wasRefused(message: BetaMessage): boolean {
  return message.stop_reason === "refusal";
}

export const LANGUAGE_NAMES: Record<string, string> = {
  ru: "Russian",
  kk: "Kazakh",
  en: "English",
};
