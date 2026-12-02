import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import statuses from "../../content/statuses.json";
import { withEdgeCache } from "../../lib/edge-cache";

export const prerender = false;

type Activity = {
    emoji?: { name?: string };
    name?: string;
    state?: string;
    type?: number;
};

type LanyardResponse = {
    success?: boolean;
    data?: {
        activities?: Activity[];
        discord_status?: string;
        discord_user?: {
            avatar?: string | null;
            global_name?: string | null;
            id: string;
            username?: string;
        };
    };
};

/**
 * Ignores unrelated activities so the profile only presents the user's intentional status text.
 */
function getCustomStatus(activities: Activity[] = []): string | null {
    const status = activities.find(
        (activity) => activity.type === 4 || activity.name === "Custom Status"
    );

    if (!status) return null;
    return [status.emoji?.name, status.state].filter(Boolean).join(" ").trim() || null;
}

/**
 * Builds a CDN URL for the user's avatar, keeping animated avatars animated.
 */
function avatarUrl(user: NonNullable<LanyardResponse["data"]>["discord_user"]): string | null {
    if (!user?.avatar) return null;
    const extension = user.avatar.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${extension}?size=256`;
}

/**
 * Normalizes Lanyard's response so clients do not depend on its upstream schema.
 */
async function loadDiscordPresence() {
    const upstream = await fetch(
        `https://api.lanyard.rest/v1/users/${encodeURIComponent(env.DISCORD_USER_ID)}`
    );

    if (!upstream.ok) {
        throw new Error(`Lanyard returned HTTP ${upstream.status}`);
    }

    const payload = (await upstream.json()) as LanyardResponse;
    if (!payload.success || !payload.data) {
        throw new Error("Lanyard did not return presence data");
    }

    const presence = payload.data;
    const status = presence.discord_status || "offline";
    return {
        status,
        statusText:
            getCustomStatus(presence.activities) ||
            (status === "offline" ? statuses[Math.floor(Math.random() * statuses.length)] : null),
        username: presence.discord_user?.global_name || presence.discord_user?.username || null,
        avatarUrl: avatarUrl(presence.discord_user),
        updatedAt: new Date().toISOString()
    };
}

/**
 * Serves cached Discord presence because frequent client polling should not pressure Lanyard.
 */
export const GET: APIRoute = async () => {
    try {
        const response = await withEdgeCache("discord-presence", 10, loadDiscordPresence);

        return Response.json(response, {
            headers: { "Cache-Control": "public, max-age=5, stale-while-revalidate=10" }
        });
    } catch (error) {
        console.error("Discord activity error:", error);
        return Response.json(
            { error: "Discord activity is temporarily unavailable." },
            { status: 502 }
        );
    }
};
