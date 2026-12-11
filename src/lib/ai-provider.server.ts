import { createOpenAI } from "@ai-sdk/openai";

export const OPENAI_MODEL = "gpt-4o-mini";

export function createOpenAIProvider() {
  const apiKey = process.env["OPENAI_API_KEY"];
  if (!apiKey) {
    throw new Error("AI is not configured. Add OPENAI_API_KEY to the server environment.");
  }
  return createOpenAI({ apiKey });
}
