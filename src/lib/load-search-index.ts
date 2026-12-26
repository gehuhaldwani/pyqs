import {
	prepareSearchItems,
	SEARCH_INDEX_PATH,
	type SearchIndex,
	type SearchItem,
} from "@/lib/search";
import { addBaseUrl } from "@/utils/site-url";

let items: Promise<SearchItem[]> | undefined;

async function fetchItems(): Promise<SearchItem[]> {
	const res = await fetch(addBaseUrl(SEARCH_INDEX_PATH), { cache: "no-cache" });
	if (!res.ok) throw new Error(`The search index returned ${res.status}`);
	return prepareSearchItems((await res.json()) as SearchIndex);
}

// Fetched once per visit, when the search first opens. A failed fetch is forgotten so the next try starts again.
function loadSearchItems(): Promise<SearchItem[]> {
	items ??= fetchItems().catch((error) => {
		items = undefined;
		throw error;
	});
	return items;
}

export { loadSearchItems };
