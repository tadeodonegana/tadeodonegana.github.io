import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) => {
	const baseUrl = site ? site.toString().replace(/\/$/, "") : "https://tadeodonegana.com";
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${baseUrl}/sitemap-0.xml</loc>
  </sitemap>
</sitemapindex>
`;

	return new Response(body, {
		headers: {
			"Content-Type": "application/xml; charset=utf-8",
		},
	});
};
