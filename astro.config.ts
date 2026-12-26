import { defineConfig, passthroughImageService } from "astro/config";
import fs from "fs";
import path from "path";
import mdx from "@astrojs/mdx";
import tailwind from "@astrojs/tailwind";
import sitemap from "@astrojs/sitemap";
import remarkUnwrapImages from "remark-unwrap-images";
import rehypeExternalLinks from "rehype-external-links";
import { remarkReadingTime } from "./src/utils/remark-reading-time";

function getPostLastModMap(): { byPath: Map<string, string>; latest: string } {
	const byPath = new Map<string, string>();
	const postsDir = path.resolve("./src/content/post");
	let latestMs = 0;

	if (fs.existsSync(postsDir)) {
		for (const entry of fs.readdirSync(postsDir, { withFileTypes: true })) {
			if (!entry.isDirectory()) continue;
			const slug = entry.name;
			const mdPath = path.join(postsDir, slug, "index.md");
			const mdxPath = path.join(postsDir, slug, "index.mdx");
			const filePath = fs.existsSync(mdPath) ? mdPath : fs.existsSync(mdxPath) ? mdxPath : null;
			if (!filePath) continue;

			const content = fs.readFileSync(filePath, "utf-8");
			const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
			if (!fmMatch) continue;
			const fm = fmMatch[1] ?? "";
			const updatedMatch = fm.match(/^updatedDate:\s*["']?([^"'\n]+)["']?/m);
			const publishMatch = fm.match(/^publishDate:\s*["']?([^"'\n]+)["']?/m);
			const rawDate = updatedMatch?.[1] ?? publishMatch?.[1];
			if (!rawDate) continue;
			const parsed = new Date(rawDate);
			if (!Number.isNaN(parsed.valueOf())) {
				const iso = parsed.toISOString();
				byPath.set(`/posts/${slug}/`, iso);
				if (parsed.valueOf() > latestMs) latestMs = parsed.valueOf();
			}
		}
	}

	const latest = latestMs > 0 ? new Date(latestMs).toISOString() : new Date().toISOString();
	return { byPath, latest };
}

const postLastMod = getPostLastModMap();

// https://astro.build/config
export default defineConfig({
	site: "https://tadeodonegana.com/",
	markdown: {
		remarkPlugins: [remarkUnwrapImages, remarkReadingTime],
		rehypePlugins: [
			[rehypeExternalLinks, { target: "_blank", rel: ["nofollow, noopener, noreferrer"] }],
		],
		remarkRehype: { footnoteLabelProperties: { className: [""] } },
		shikiConfig: {
			theme: "dracula",
			wrap: true,
		},
	},
	integrations: [
		mdx({}),
		tailwind({
			applyBaseStyles: false,
		}),
		sitemap({
			filter: (page) => {
				const pathname = new URL(page).pathname;
				if (pathname.startsWith("/tags/")) return false;
				if (pathname === "/brand/") return false;
				return true;
			},
			serialize: (item) => {
				const pathname = new URL(item.url).pathname;
				const lastmod = postLastMod.byPath.get(pathname) ?? postLastMod.latest;
				return {
					...item,
					lastmod,
				};
			},
		}),
	],
	image: {
		domains: ["webmention.io"],
		service: passthroughImageService(),
	},
	// https://docs.astro.build/en/guides/prefetch/
	prefetch: true,
	vite: {
		plugins: [rawFonts([".ttf"])],
		optimizeDeps: {
			noDiscovery: true,
			include: [],
			exclude: ["@resvg/resvg-js"],
		},
	},
});

function rawFonts(ext: Array<string>) {
	return {
		name: "vite-plugin-raw-fonts",
		// eslint-disable-next-line @typescript-eslint/ban-ts-comment
		// @ts-ignore:next-line
		transform(_, id) {
			if (ext.some((e) => id.endsWith(e))) {
				const buffer = fs.readFileSync(id);
				return {
					code: `export default ${JSON.stringify(buffer)}`,
					map: null,
				};
			}
		},
	};
}
