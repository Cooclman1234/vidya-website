import { forLearner } from "@/infrastructure/auth/routeGuard";
import { availableModels, tutorProviders } from "@/infrastructure/tutor/providers";
import type { ImagesResponse } from "@/infrastructure/tutor/wire";

/**
 * POST /api/tutor/images — keeps pictures of the sources' pages with the
 * model's provider (for Claude, the Files API), so each question refers to
 * them by id instead of sending every picture again. Takes a multipart form
 * with one `page` part (image/jpeg) per picture; returns their ids in order.
 * The pictures expire after 7 days. 501 when the provider has no uploads:
 * the browser then sends pictures inline.
 *
 * Ids belong to one provider. There is only one today; with more, the
 * browser would need to upload again when the learner switches provider.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGES = 50;
const MAX_IMAGE_BYTES = 4_000_000;
const KEEP_SECONDS = 7 * 24 * 60 * 60;
const PARALLEL_UPLOADS = 6;

export const POST = forLearner(async (request) => {
  const models = availableModels();
  if (models.length === 0) {
    return fail(503, "The tutor isn’t set up yet: add ANTHROPIC_API_KEY to .env.local and restart the dev server.");
  }
  const provider = tutorProviders[models[0].provider];
  if (!provider.uploadImage) return fail(501, "This tutor takes pictures inline.");

  let pages: File[];
  try {
    pages = (await request.formData()).getAll("page").filter((p): p is File => p instanceof File);
  } catch {
    return fail(400, "The pictures couldn’t be read.");
  }
  const ok =
    pages.length > 0 &&
    pages.length <= MAX_IMAGES &&
    pages.every((p) => p.type === "image/jpeg" && p.size > 0 && p.size <= MAX_IMAGE_BYTES);
  if (!ok) return fail(400, "These pictures can’t be uploaded.");

  const ids: string[] = new Array(pages.length);
  try {
    let next = 0;
    const worker = async () => {
      while (next < pages.length) {
        const i = next++;
        ids[i] = await provider.uploadImage!(pages[i], KEEP_SECONDS, request.signal);
      }
    };
    await Promise.all(Array.from({ length: Math.min(PARALLEL_UPLOADS, pages.length) }, worker));
  } catch (error) {
    console.error("[tutor] image upload:", error);
    return fail(502, "The pictures couldn’t be uploaded.");
  }

  const body: ImagesResponse = { ids };
  return Response.json(body, { headers: { "cache-control": "no-store" } });
});

function fail(status: number, message: string) {
  return Response.json({ message }, { status });
}
