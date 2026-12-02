/**
 * Shares upstream responses across every isolate in a Cloudflare colo through the Workers
 * Cache API, so client polling does not turn into one upstream request per visitor.
 * The Cache API is a no-op on workers.dev hostnames, where every call loads fresh.
 */
export async function withEdgeCache<T>(
    key: string,
    ttlSeconds: number,
    load: () => Promise<T>
): Promise<T> {
    const cache = (caches as unknown as { default: Cache }).default;
    const request = new Request(`https://edge-cache.internal/${encodeURIComponent(key)}`);

    const cached = await cache.match(request);
    if (cached) return (await cached.json()) as T;

    const value = await load();
    await cache.put(
        request,
        Response.json(value, {
            headers: { "Cache-Control": `public, max-age=${ttlSeconds}` }
        })
    );
    return value;
}
