import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createOpenAIProvider, OPENAI_MODEL } from "@/lib/ai-provider.server";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/ask")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
        const url = process.env["SUPABASE_URL"];
        const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!url || !key) return new Response("Assistant is not configured", { status: 500 });
        if (token.split(".").length !== 3) return new Response("Unauthorized", { status: 401 });

        const db = createClient<Database>(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            headers: { Authorization: `Bearer ${token}` },
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              h.set("apikey", key);
              return fetch(input, { ...init, headers: h });
            },
          },
        });
        const { data: claims, error: authErr } = await db.auth.getClaims(token);
        if (authErr || !claims?.claims?.sub) return new Response("Unauthorized", { status: 401 });

        if (!process.env["OPENAI_API_KEY"]) {
          return new Response(
            "AI is not configured. Add OPENAI_API_KEY to the server environment.",
            { status: 500 },
          );
        }
        const body = (await request.json().catch(() => null)) as { messages?: unknown } | null;
        if (!body || !Array.isArray(body.messages))
          return new Response("Invalid request", { status: 400 });

        const { streamText, convertToModelMessages, stepCountIs } = await import("ai");
        const { createOpenAI } = await import("@ai-sdk/openai");
        const { buildAskTools, ASK_SYSTEM } = await import("@/lib/ask-syan.server");

        const messages = body.messages as import("ai").UIMessage[];
        const { tools, organisation } = await buildAskTools(db);
        const provider = createOpenAIProvider();

        const result = streamText({
          model: provider.responses(OPENAI_MODEL),
          system: ASK_SYSTEM(organisation, new Date().toISOString().slice(0, 10)),
          messages: await convertToModelMessages(messages),
          tools,
          stopWhen: stepCountIs(50),
          abortSignal: request.signal,
          providerOptions: { openai: { store: false } },
        });

        return result.toUIMessageStreamResponse({
          originalMessages: messages,
          sendReasoning: false,
          onError: (e) => {
            const msg = e instanceof Error ? e.message : String(e);
            if (/402|credit/i.test(msg))
              return "Your workspace has run out of AI credits. Add credits and try again.";
            if (/429|rate|busy/i.test(msg))
              return "Too many requests right now. Please wait a moment and try again.";
            console.error("[ask-syan]", msg);
            return "Ask SYAN couldn't answer just now. Please try again.";
          },
        });
      },
    },
  },
});
