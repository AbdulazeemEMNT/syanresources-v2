import assert from "node:assert/strict";
import test from "node:test";
import { parseJobDrafts, parseMentionClassifications } from "../src/lib/ai-output.ts";
import { createOpenAIProvider, OPENAI_MODEL } from "../src/lib/ai-provider.server.ts";

test("builds the official OpenAI Responses model without a gateway", () => {
  const previousKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "sk-test-no-network";
  try {
    const model = createOpenAIProvider().responses(OPENAI_MODEL);
    assert.equal(model.modelId, "gpt-4o-mini");
    assert.equal(model.provider, "openai.responses");
  } finally {
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
  }
});

test("reports a missing OpenAI API key clearly", () => {
  const previousKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  try {
    assert.throws(createOpenAIProvider, /OPENAI_API_KEY/);
  } finally {
    if (previousKey !== undefined) process.env.OPENAI_API_KEY = previousKey;
  }
});

const classificationFixture = JSON.stringify({
  items: [
    { i: 0, sentiment: "positive", topic: "Results", relevance: 0.9 },
    { i: 1, sentiment: "neutral", topic: "Leadership", relevance: 0.7 },
  ],
});

const draft = (style) => ({
  style,
  short_description: "A clear role summary.",
  full_description: "A detailed role description for an experienced communications professional.",
  responsibilities: [
    "Lead planning",
    "Build media relationships",
    "Prepare reporting",
    "Coordinate delivery",
    "Review outcomes",
  ],
  requirements: [
    "Relevant experience",
    "Strong writing",
    "Sound judgement",
    "Good organisation",
    "Collaborative approach",
  ],
});

test("parses complete mention classifications by original item index", () => {
  const result = parseMentionClassifications(classificationFixture, 2);
  assert.equal(result.size, 2);
  assert.equal(result.get(1)?.topic, "Leadership");
});

test("accepts fenced JSON and rejects incomplete, duplicate, or invalid classifications", () => {
  assert.equal(
    parseMentionClassifications(`\`\`\`json\n${classificationFixture}\n\`\`\``, 2).size,
    2,
  );
  assert.throws(
    () => parseMentionClassifications('{"items":[]}', 1),
    /could not classify all coverage items/i,
  );
  assert.throws(
    () =>
      parseMentionClassifications(
        '{"items":[{"i":0,"sentiment":"positive","topic":"News","relevance":0.5},{"i":0,"sentiment":"neutral","topic":"News","relevance":0.5}]}',
        2,
      ),
    /invalid coverage labels/i,
  );
  assert.throws(
    () =>
      parseMentionClassifications(
        '{"items":[{"i":0,"sentiment":"unknown","topic":"News","relevance":0.5}]}',
        1,
      ),
    /could not classify all coverage items/i,
  );
});

test("parses exactly three complete, distinct job drafts", () => {
  const result = parseJobDrafts(
    JSON.stringify({
      drafts: [draft("Concise"), draft("Detailed"), draft("Editorial")],
    }),
  );
  assert.equal(result.length, 3);
  assert.deepEqual(
    result.map((item) => item.style),
    ["Concise", "Detailed", "Editorial"],
  );
});

test("rejects incomplete or duplicate job drafts", () => {
  assert.throws(
    () => parseJobDrafts(JSON.stringify({ drafts: [draft("Concise"), draft("Detailed")] })),
    /incomplete job drafts/i,
  );
  assert.throws(
    () =>
      parseJobDrafts(
        JSON.stringify({ drafts: [draft("Concise"), draft("Concise"), draft("Editorial")] }),
      ),
    /incomplete job drafts/i,
  );
  assert.throws(
    () =>
      parseJobDrafts(
        JSON.stringify({
          drafts: [
            draft("Concise"),
            { ...draft("Detailed"), requirements: [] },
            draft("Editorial"),
          ],
        }),
      ),
    /incomplete job drafts/i,
  );
});
