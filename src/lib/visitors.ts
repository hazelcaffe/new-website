import { env } from "cloudflare:workers";

/**
 * Counts unique visitors without recording the caller.
 */
export async function countVisitors(): Promise<number> {
    const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM visitors").first<{
        count: number;
    }>();
    return row?.count ?? 0;
}

/**
 * Inserts and counts in one batch so concurrent first visits cannot be lost or double counted.
 */
export async function recordVisitor(ip: string): Promise<{ count: number; newVisitor: boolean }> {
    const [insert, total] = await env.DB.batch<{ count: number }>([
        env.DB.prepare("INSERT OR IGNORE INTO visitors (ip) VALUES (?)").bind(ip),
        env.DB.prepare("SELECT COUNT(*) AS count FROM visitors")
    ]);

    return {
        count: total.results[0]?.count ?? 0,
        newVisitor: insert.meta.changes > 0
    };
}
