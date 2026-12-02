import type { APIRoute } from "astro";
import { loadButtons } from "../../../lib/buttons";

export const prerender = false;

/**
 * Preserves configured button order while still exposing newly added unconfigured files.
 */
export const GET: APIRoute = () =>
    Response.json(loadButtons(), {
        headers: { "Cache-Control": "no-cache" }
    });
