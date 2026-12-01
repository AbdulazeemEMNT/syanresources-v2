import { WORK_COVER_BUCKET } from "./works";

let warnedMissingServiceRoleKey = false;

export async function createCoverUrlMap(paths: string[]): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  if (!paths.length) return urls;

  if (!process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
    if (!warnedMissingServiceRoleKey) {
      console.warn(
        "[Supabase] SUPABASE_SERVICE_ROLE_KEY is not configured; private cover images are omitted.",
      );
      warnedMissingServiceRoleKey = true;
    }
    return urls;
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage
    .from(WORK_COVER_BUCKET)
    .createSignedUrls(paths, 60 * 60 * 24);
  if (error) throw new Error(`Could not sign private cover image URLs: ${error.message}`);

  data?.forEach((item) => {
    if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  });
  return urls;
}
