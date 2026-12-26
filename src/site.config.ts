import type { SiteConfig } from "@/types";

export const siteConfig: SiteConfig = {
	// Used as both a meta property (src/components/BaseHead.astro) & the generated satori png (src/pages/og-image/[slug].png.ts)
	author: "Tadeo Donegana Braunschweig",
	// Meta property used to construct the meta title property, found in src/components/BaseHead.astro
	title: "Tadeo Donegana Braunschweig · AI Engineer",
	// Meta property used as the default description meta property (~150 chars)
	description:
		"Tadeo Donegana Braunschweig — AI Engineer at Taste Labs (ex-Tiendanube, Lemon). Writing on production AI agents, LangGraph, MCP, and engineering.",
	// HTML lang property, found in src/layouts/Base.astro
	lang: "en-US",
	// Meta property, found in src/components/BaseHead.astro
	ogLocale: "en_US",
	logoUrl: "https://avatars.githubusercontent.com/u/75747222?v=4",
	// Date.prototype.toLocaleDateString() parameters, found in src/utils/date.ts.
	date: {
		locale: "en-US",
		options: {
			day: "numeric",
			month: "short",
			year: "numeric",
		},
	},
	webmentions: {
		link: "",
	},
};

// Used to generate links in both the Header & Footer.
export const menuLinks: Array<{ title: string; path: string }> = [
	{
		title: "Home",
		path: "/",
	},
	{
		title: "About",
		path: "/about/",
	},
	{
		title: "Blog",
		path: "/posts/",
	},
	{
		title: "Projects",
		path: "/projects/",
	},
	{
		title: "Talks",
		path: "/talks/",
	},
];
