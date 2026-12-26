import { siteConfig } from "@/site-config";
import type { JsonLd } from "@/types";

export const SITE_URL = "https://tadeodonegana.com";
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

export function getPersonSchema(): JsonLd {
	return {
		"@context": "https://schema.org",
		"@type": "Person",
		"@id": PERSON_ID,
		name: siteConfig.author,
		url: `${SITE_URL}/`,
		image: siteConfig.logoUrl,
		jobTitle: "AI Engineer, Member of Technical Staff",
		description:
			"AI Engineer and Member of Technical Staff at Taste Labs, previously at Tiendanube and Lemon. Teaches AI agents in production at UNICEN and organizes tech meetups in Argentina.",
		worksFor: {
			"@type": "Organization",
			name: "Taste Labs",
			url: "https://www.tastelabs.com/",
		},
		alumniOf: {
			"@type": "CollegeOrUniversity",
			name: "Universidad de Palermo",
			url: "https://www.palermo.edu/",
		},
		sameAs: [
			"https://github.com/tadeodonegana",
			"https://www.linkedin.com/in/tadeo-donegana-braunschweig/",
			"https://x.com/tadeodonegana",
			"https://www.youtube.com/@ElTallerDeTD",
			"https://www.youtube.com/@tadeodonegana",
			"https://www.tastelabs.com/",
		],
		knowsAbout: [
			"Artificial Intelligence",
			"AI Agents",
			"LangGraph",
			"LangChain",
			"Model Context Protocol",
			"Software Engineering",
		],
	};
}

export function getWebSiteSchema(): JsonLd {
	return {
		"@context": "https://schema.org",
		"@type": "WebSite",
		"@id": WEBSITE_ID,
		name: siteConfig.author,
		url: `${SITE_URL}/`,
		description: siteConfig.description,
		inLanguage: siteConfig.lang,
		author: {
			"@id": PERSON_ID,
		},
	};
}

export function getBlogPostingSchema(input: {
	title: string;
	description: string;
	publishDate: Date;
	updatedDate?: Date | undefined;
	canonicalUrl: string;
	imageUrl: string;
	tags?: string[];
}): JsonLd {
	return {
		"@context": "https://schema.org",
		"@type": "BlogPosting",
		headline: input.title,
		description: input.description,
		datePublished: input.publishDate.toISOString(),
		dateModified: (input.updatedDate ?? input.publishDate).toISOString(),
		url: input.canonicalUrl,
		mainEntityOfPage: {
			"@type": "WebPage",
			"@id": input.canonicalUrl,
		},
		image: input.imageUrl,
		inLanguage: siteConfig.lang,
		author: {
			"@type": "Person",
			"@id": PERSON_ID,
			name: siteConfig.author,
			url: `${SITE_URL}/`,
		},
		publisher: {
			"@type": "Person",
			"@id": PERSON_ID,
			name: siteConfig.author,
			url: `${SITE_URL}/`,
		},
		...(input.tags && input.tags.length > 0 ? { keywords: input.tags.join(", ") } : {}),
	};
}

export function getFaqSchema(faqs: Array<{ question: string; answer: string }>): JsonLd {
	return {
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: faqs.map((faq) => ({
			"@type": "Question",
			name: faq.question,
			acceptedAnswer: {
				"@type": "Answer",
				text: faq.answer,
			},
		})),
	};
}
