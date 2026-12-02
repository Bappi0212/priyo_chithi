import { requireAdminApi } from "@/lib/auth/server";
import { handleRouteError, jsonOk } from "@/lib/server/api";
import { getSlugProblem, slugify, SLUG_PROBLEM_MESSAGES, type SlugProblem } from "@/lib/slug";
import { getRepository } from "@/lib/storage";

export async function GET(request: Request): Promise<Response> {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;

    const { searchParams } = new URL(request.url);
    const slug = slugify((searchParams.get("slug") ?? "").slice(0, 200));
    const exceptId = searchParams.get("exceptId")?.trim().slice(0, 100) || undefined;

    let problem: SlugProblem | "taken" | null = getSlugProblem(slug);
    if (problem === null && (await getRepository().isSlugTaken(slug, exceptId))) {
      problem = "taken";
    }

    const message =
      problem === null
        ? "লিংকটি ব্যবহার করা যাবে"
        : problem === "taken"
          ? "এই লিংকটি আগে থেকেই ব্যবহৃত হচ্ছে"
          : SLUG_PROBLEM_MESSAGES[problem];

    return jsonOk({ slug, available: problem === null, problem, message });
  } catch (error) {
    return handleRouteError(error, "api/admin/slug-check GET");
  }
}
