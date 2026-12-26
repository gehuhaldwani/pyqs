import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { createSearchIndex } from "@/lib/create-search-index";

// This route has no cacheKey, so every build regenerates it.
export const GET: APIRoute = async () => {
	const entries = await getCollection("fs");
	const index = createSearchIndex(entries.map((entry) => entry.data));
	return new Response(JSON.stringify(index), {
		headers: { "Content-Type": "application/json" },
	});
};
