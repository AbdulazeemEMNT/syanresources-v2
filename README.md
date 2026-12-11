# SYAN Media

## Local development

1. If `.env` does not already exist, copy `.env.example` to `.env`.
2. In your Supabase project settings, copy the project URL, project reference, and publishable key into the matching variables.
3. Add a server-side secret key to `SUPABASE_SERVICE_ROLE_KEY`. This is required to sign URLs for private case-study and article covers and for privileged server-side operations. Keep it server-only: never use a `VITE_` prefix, expose it in browser code, or commit `.env`.
4. Install dependencies with `npm install`, then start the app with `npm run dev`.

The public Supabase URL and publishable key can serve public CMS reads, but they cannot sign URLs for objects in the private `work-covers` bucket. If the server logs a missing `SUPABASE_SERVICE_ROLE_KEY` warning, add the key to `.env` and restart the dev server.

## Deploying to Vercel

The production build uses Nitro's Vercel preset. In the Vercel project settings, use the repository root as the Root Directory and `npm run build` as the Build Command. Add the server-side environment variables from `.env.example` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`) in Vercel's Environment Variables settings for each deployment environment. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_PROJECT_ID`, and `VITE_SUPABASE_PUBLISHABLE_KEY` there as well for browser-side Supabase access. Keep secret keys server-only; never add a `VITE_` prefix to them.

Ask SYAN, AI mention classification, and AI job-description drafting use OpenAI directly and require the server-only `OPENAI_API_KEY`. Refreshing news coverage also requires the server-only `FIRECRAWL_API_KEY`. Add both to `.env` for local development and to the deployment environment for production; neither key should use a `VITE_` prefix.

## Website photography

Landing-page hero and About Us photography is stored in `src/assets` and imported directly by the homepage and About page. Keep those image files in the repository so the same images are used in local development and production.
