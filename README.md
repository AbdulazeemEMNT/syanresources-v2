# SYAN Media

## Local development

1. If `.env` does not already exist, copy `.env.example` to `.env`.
2. In your Supabase project settings, copy the project URL, project reference, and publishable key into the matching variables.
3. Add a server-side secret key to `SUPABASE_SERVICE_ROLE_KEY`. This is required to sign URLs for private case-study and article covers and for privileged server-side operations. Keep it server-only: never use a `VITE_` prefix, expose it in browser code, or commit `.env`.
4. Install dependencies with `npm install`, then start the app with `npm run dev`.

The public Supabase URL and publishable key can serve public CMS reads, but they cannot sign URLs for objects in the private `work-covers` bucket. If the server logs a missing `SUPABASE_SERVICE_ROLE_KEY` warning, add the key to `.env` and restart the dev server.

## Website photography

Landing-page hero and About Us photography is stored in `src/assets` and imported directly by the homepage and About page. Keep those image files in the repository so the same images are used in local development and production.
