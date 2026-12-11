import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createOpenAIProvider, OPENAI_MODEL } from "@/lib/ai-provider.server";
import { parseJobDrafts, type JobDraftOutput } from "@/lib/ai-output";

const input = z.object({
  title: z.string().trim().min(2).max(160),
  department: z.string().trim().max(120).default(""),
  employment_type: z.string().trim().max(60).default(""),
  location: z.string().trim().max(120).default(""),
  notes: z.string().trim().max(3000).default(""),
});

export type JobDraft = JobDraftOutput;

export const draftJobDescription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }): Promise<JobDraft[]> => {
    const { data: allowed } = await context.supabase.rpc("has_permission", {
      _user_id: context.userId,
      _permission: "careers.manage",
    });
    if (!allowed) throw new Error("You don't have permission to draft job descriptions.");

    const provider = createOpenAIProvider();
    const { streamText } = await import("ai");

    const result = streamText({
      model: provider.responses(OPENAI_MODEL),
      system:
        'You write job adverts for SYAN Media, a Lagos-based reputation, media relations, search/AI visibility and intelligence agency. Write in confident, precise British English. Write THREE distinct drafts of the same role in different styles: 1) "Concise" — crisp and to the point; 2) "Detailed" — thorough and structured; 3) "Editorial" — bold, persuasive, brand-led. Return ONLY a JSON object {"drafts": [...]} with exactly 3 items, each with keys: style (the style name), short_description (1-2 sentences, max 220 chars), full_description (2-3 short paragraphs), responsibilities (5-8 strings), requirements (5-8 strings). No markdown.',
      prompt: `Job title: ${data.title}\nDepartment: ${data.department || "-"}\nEmployment type: ${data.employment_type || "-"}\nLocation: ${data.location || "-"}\nRole notes: ${data.notes || "-"}`,
      providerOptions: { openai: { store: false } },
    });
    return parseJobDrafts(await result.text);
  });
