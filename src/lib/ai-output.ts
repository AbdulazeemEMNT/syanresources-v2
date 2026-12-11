import { z } from "zod";

const classificationSchema = z.object({
  items: z.array(
    z.object({
      i: z.number().int().min(0),
      sentiment: z.enum(["positive", "neutral", "negative"]),
      topic: z.string().trim().min(1).max(60),
      relevance: z.number().min(0).max(1),
    }),
  ),
});

export type MentionClassification = z.infer<typeof classificationSchema>["items"][number];

const jobDraftSchema = z.object({
  style: z.enum(["Concise", "Detailed", "Editorial"]),
  short_description: z.string().trim().min(1).max(220),
  full_description: z.string().trim().min(1).max(6000),
  responsibilities: z.array(z.string().trim().min(1)).min(5).max(8),
  requirements: z.array(z.string().trim().min(1)).min(5).max(8),
});

export type JobDraftOutput = z.infer<typeof jobDraftSchema>;

function parseJson(text: string): unknown {
  const normalized = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  try {
    return JSON.parse(normalized);
  } catch {
    throw new Error("The AI returned an unexpected response. Please try again.");
  }
}

export function parseMentionClassifications(text: string, expectedCount: number) {
  const parsed = classificationSchema.safeParse(parseJson(text));
  if (!parsed.success || parsed.data.items.length !== expectedCount) {
    throw new Error(
      "AI could not classify all coverage items. Please try checking for coverage again.",
    );
  }

  const labels = new Map<number, MentionClassification>();
  for (const item of parsed.data.items) {
    if (item.i >= expectedCount || labels.has(item.i)) {
      throw new Error(
        "AI returned invalid coverage labels. Please try checking for coverage again.",
      );
    }
    labels.set(item.i, item);
  }
  if (labels.size !== expectedCount) {
    throw new Error(
      "AI could not classify all coverage items. Please try checking for coverage again.",
    );
  }
  return labels;
}

export function parseJobDrafts(text: string): JobDraftOutput[] {
  const parsed = z.object({ drafts: z.array(jobDraftSchema).length(3) }).safeParse(parseJson(text));
  if (!parsed.success || new Set(parsed.data.drafts.map((draft) => draft.style)).size !== 3) {
    throw new Error("The AI returned incomplete job drafts. Please try again.");
  }
  return parsed.data.drafts;
}
