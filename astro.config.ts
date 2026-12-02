import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import cloudflare from "@astrojs/cloudflare";
import { unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { markdownLinks } from "./src/lib/markdown-links";

/**
 * Resolves the deployed commit in Node because prerendering runs inside workerd without Git.
 */
function buildCommit(): string {
    const fromCi = process.env.WORKERS_CI_COMMIT_SHA || process.env.GITHUB_SHA;
    if (fromCi) return fromCi.slice(0, 7);
    try {
        return execFileSync("git", ["rev-parse", "--short=7", "HEAD"], {
            encoding: "utf8"
        }).trim();
    } catch {
        return "source";
    }
}

/**
 * Snapshots the 88x31 directory at build time because Workers have no filesystem.
 */
function buttonFiles(): string[] {
    try {
        return readdirSync("public/88x31", { withFileTypes: true })
            .filter((entry) => entry.isFile())
            .map((entry) => entry.name)
            .sort();
    } catch {
        return [];
    }
}

export default defineConfig({
    site: "https://qwq.sh",
    adapter: cloudflare({ imageService: "passthrough" }),
    session: false,
    trailingSlash: "never",
    build: { format: "file" },
    integrations: [sitemap()],
    markdown: {
        processor: unified({ rehypePlugins: [markdownLinks] })
    },
    vite: {
        define: {
            __BUILD_COMMIT__: JSON.stringify(buildCommit()),
            __BUTTON_FILES__: JSON.stringify(buttonFiles())
        }
    }
});
