import { getPublicInvitationView } from "@/lib/data/public";
import { buildEventIcs } from "@/lib/ics";
import { handleRouteError, jsonError } from "@/lib/server/api";
import { isValidSlug } from "@/lib/slug";

type Context = { params: Promise<{ slug: string; eventId: string }> };

export async function GET(_request: Request, { params }: Context): Promise<Response> {
  try {
    const { slug, eventId } = await params;
    if (!isValidSlug(slug)) return jsonError(404, "not_found", "Not found.");

    const view = await getPublicInvitationView(slug);
    if (!view || view.availability !== "live") {
      return jsonError(404, "not_found", "Not found.");
    }

    const { events } = view.invitation.content;
    const index = events.findIndex((event) => event.id === eventId);
    if (index === -1) return jsonError(404, "not_found", "Not found.");

    const ics = buildEventIcs(view.invitation, events[index]);
    if (!ics) return jsonError(404, "not_found", "This event has no date yet.");

    return new Response(ics, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}-${index + 1}.ics"`,
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleRouteError(error, "api/ics GET");
  }
}
