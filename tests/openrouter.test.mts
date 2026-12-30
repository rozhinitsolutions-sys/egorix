import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { z } from "zod";
import { startServer } from "./helpers";

type Sent = { auth?: string; url?: string; body: { model: string; provider?: { require_parameters: boolean }; response_format?: { json_schema: { strict: boolean; schema: { additionalProperties: boolean } } }; reasoning?: object; messages: { content: string }[] } };
let sent: Sent[] = [];
/** Holds back the next answer, once. */
let delay = 0;
let replies: { status?: number; body: object }[] = [];
const srv = await startServer((req, res, body) => {
  sent.push({ auth: req.headers.authorization, url: req.url, body: JSON.parse(body) });
  const reply = replies.shift()!;
  res.statusCode = reply.status ?? 200;
  res.setHeader("content-type", "application/json");
  setTimeout(() => res.end(JSON.stringify(reply.body)), delay);
  delay = 0;
});
Object.assign(process.env, { OPENROUTER_API_KEY: "or-test", OPENROUTER_BASE_URL: `${srv.url}/api/v1`, NEWS_AI_MODEL: "", NEWS_AI_CHECK_MODEL: "", NEWS_AI_EFFORT: "", NEWS_AI: "auto" });
const { askAi } = await import("../src/lib/news/ai");
const { newsConfig } = await import("../src/lib/news/config");

const schema = z.object({ score: z.number().int(), same: z.number().int().nullable() });
const ask = () => askAi({ system: "Judge.", prompt: "Text", schema });
const says = (content: string, finish_reason = "stop") => ({ body: { choices: [{ finish_reason, message: { content } }] } });

beforeEach(() => {
  sent = [];
  replies = [];
});
after(() => srv.server.close());

test("an OpenRouter key turns the AI on and requests carry a strict schema", async () => {
  assert.equal(newsConfig.ai.enabled, true);
  assert.equal(newsConfig.ai.provider, "openrouter");
  replies = [says('{"score":70,"same":null}')];
  assert.deepEqual(await ask(), { kind: "ok", data: { score: 70, same: null } });
  const [{ auth, url, body }] = sent;
  assert.equal(auth, "Bearer or-test");
  assert.equal(url, "/api/v1/chat/completions");
  assert.equal(body.model, "qwen/qwen3.8-flash");
  assert.equal(body.provider?.require_parameters, true);
  assert.equal(body.response_format?.json_schema.strict, true);
  assert.equal(body.response_format?.json_schema.schema.additionalProperties, false);
  assert.doesNotMatch(JSON.stringify(body), /minimum|\$schema/);
  assert.deepEqual(body.reasoning, { effort: "none" });
});

test("a model without structured output gets the schema in words", async () => {
  replies = [{ status: 404, body: { error: { code: 404, message: "No endpoints found" } } }, says('```json\n{"score":1,"same":2}\n```')];
  assert.deepEqual(await ask(), { kind: "ok", data: { score: 1, same: 2 } });
  assert.equal(sent[1].body.response_format, undefined);
  assert.match(sent[1].body.messages[0].content, /JSON Schema/);
});

test("temporary failures are retried, also inside a 200 answer; after a malformed answer the other model is asked", async () => {
  replies = [{ body: { error: { code: 502, message: "down" } } }, says('{"score":"many"}'), says('{"score":5,"same":null}')];
  assert.equal((await ask()).kind, "ok");
  assert.deepEqual(sent.map((s) => s.body.model), ["qwen/qwen3.8-flash", "qwen/qwen3.8-flash", "deepseek/deepseek-v4-flash-0731"]);
});

test("a list with one possible reading is not paid for twice", async () => {
  replies = [says('[{"score":5,"same":null}]')];
  assert.deepEqual(await ask(), { kind: "ok", data: { score: 5, same: null } });
  const pairs = z.object({ pairs: z.array(z.object({ id: z.number().int(), same: z.boolean() })) });
  const compare = () => askAi({ system: "Compare.", prompt: "Text", schema: pairs });
  replies = [says('[{"id":0,"same":false}]')];
  assert.deepEqual(await compare(), { kind: "ok", data: { pairs: [{ id: 0, same: false }] } });
  replies = [says('[{"id":0,"same":false},{"id":1,"same":true}]')];
  assert.equal((await compare()).kind, "ok");
  assert.equal(sent.length, 3);
});

test("a list that could mean anything goes to the other model", async () => {
  for (const unclear of ["[]", '[{"score":5,"same":null},{"score":6,"same":null}]', '["score"]']) {
    sent = [];
    replies = [says(unclear), says('{"score":7,"same":null}')];
    assert.deepEqual(await ask(), { kind: "ok", data: { score: 7, same: null } }, unclear);
    assert.equal(sent.length, 2, unclear);
  }
});

test("thoughts before the answer are ignored, and the error shows what came instead", async () => {
  replies = [says('<think>maybe {"score":1}</think>{"score":5,"same":null}')];
  assert.deepEqual(await ask(), { kind: "ok", data: { score: 5, same: null } });
  replies = [says("{}"), says("I cannot do that")];
  await assert.rejects(ask(), /required format \(no JSON\): I cannot do that/);
  // An empty answer is asked for once more, and only once.
  replies = [says("{}"), says(""), says('{"score":7,"same":null}')];
  assert.equal((await ask()).kind, "ok");
  replies = [says("{}"), says(""), says("")];
  await assert.rejects(ask(), /empty answer/);
});

test("a slow model is not waited for twice", async () => {
  replies = [{ body: {} }, says('{"score":5,"same":null}')];
  delay = 400;
  const answer = await askAi({ system: "Judge.", prompt: "Text", schema, timeoutMs: 150 });
  assert.equal(answer.kind, "ok");
  assert.equal(sent.length, 2);
});

test("an empty balance is reported in plain words and not retried", async () => {
  replies = [{ status: 402, body: { error: { code: 402, message: "Insufficient credits" } } }];
  await assert.rejects(ask(), /балансе OpenRouter/);
  assert.equal(sent.length, 1);
});

test("refusals and cut-off answers never pass as a result", async () => {
  replies = [says("", "content_filter"), says("", "content_filter"), says('{"score":5,"same":null}', "length"), says('{"score":5,"same":null}', "length")];
  assert.equal((await ask()).kind, "refused");
  await assert.rejects(ask(), /cut off/);
});

test("the other model answers when the first refuses or is not offered", async () => {
  const models = () => sent.map((s) => s.body.model);
  replies = [says("", "content_filter"), says('{"score":5,"same":null}')];
  assert.equal((await ask()).kind, "ok");
  assert.deepEqual(models(), ["qwen/qwen3.8-flash", "deepseek/deepseek-v4-flash-0731"]);
  sent = [];
  const gone = { status: 404, body: { error: { code: 404, message: "No such model" } } };
  replies = [gone, gone, says('{"score":6,"same":null}')];
  assert.equal((await ask()).kind, "ok");
  assert.equal(models().at(-1), "deepseek/deepseek-v4-flash-0731");
});

test("an answer cut off by one model is asked from the other", async () => {
  replies = [{ body: { choices: [{ finish_reason: "length", message: { content: "" } }] } }, says('{"score":5,"same":null}')];
  assert.equal((await ask()).kind, "ok");
  assert.equal(sent[1].body.model, "deepseek/deepseek-v4-flash-0731");
});
