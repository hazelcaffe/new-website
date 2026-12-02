import type { APIRoute } from "astro";
import { countVisitors, recordVisitor } from "../../lib/visitors";

export const prerender = false;

const noStoreHeaders = {
    Allow: "GET, POST, OPTIONS",
    "Cache-Control": "private, no-store, max-age=0",
    "CDN-Cache-Control": "no-store"
};

/**
 * Cloudflare always sets cf-connecting-ip on requests that reach a Worker.
 */
function visitorIp(request: Request, clientAddress: string | undefined): string {
    return request.headers.get("cf-connecting-ip")?.trim() || clientAddress || "unknown";
}

/**
 * Converts storage failures into a stable client-facing error.
 */
async function respond(load: () => Promise<object>): Promise<Response> {
    try {
        return Response.json(await load(), { headers: noStoreHeaders });
    } catch (error) {
        console.error("Visitor counter error:", error);
        return Response.json(
            { error: "Visitor counter is temporarily unavailable." },
            { status: 500, headers: noStoreHeaders }
        );
    }
}

/**
 * Advertises supported methods for clients that perform preflight checks.
 */
export const OPTIONS: APIRoute = () => new Response(null, { status: 204, headers: noStoreHeaders });

/**
 * Reads the count, or records the caller when `?record=1` is present.
 */
export const GET: APIRoute = ({ request, clientAddress, url }) =>
    respond(async () =>
        url.searchParams.get("record") === "1"
            ? recordVisitor(visitorIp(request, clientAddress))
            : { count: await countVisitors() }
    );

/**
 * Records the caller and returns the updated count.
 */
export const POST: APIRoute = ({ request, clientAddress }) =>
    respond(() => recordVisitor(visitorIp(request, clientAddress)));
