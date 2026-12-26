// The site search's index format and matching. The browser and the build both use it, so it only imports types.
import type { FileKind } from "@/lib/content/schema";
import type { ExamTag } from "@/lib/exam-types";

const SEARCH_INDEX_PATH = "/search-index.json";

type SearchIndexFile = {
	// The file's folder, as a place in the index's folder list. -1 is the root.
	folder: number;
	name: string;
	title: string;
	kind: FileKind;
	exam?: ExamTag;
};

// Folders and files are in the order they show in when they match equally well.
type SearchIndex = {
	folders: string[];
	files: SearchIndexFile[];
};

type SearchItem = {
	path: string;
	title: string;
	// The folders above it, outermost first.
	trail: string[];
	kind: "dir" | FileKind;
	exam?: ExamTag;
	nameWords: string[];
	trailWords: string[];
	text: string;
};

type SearchResults = {
	items: SearchItem[];
	// How many matched, which can be more than the items returned.
	total: number;
};

function toWords(text: string): string[] {
	return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

function toItem(
	item: Pick<SearchItem, "path" | "title" | "trail" | "kind" | "exam">,
	name: string,
): SearchItem {
	const { path, title, trail, exam } = item;
	const nameText = [name, title, exam?.label, exam?.date].join(" ");
	return {
		...item,
		nameWords: toWords(nameText),
		trailWords: toWords(trail.join(" ")),
		text: `${path} ${nameText}`.toLowerCase(),
	};
}

function prepareSearchItems(index: SearchIndex): SearchItem[] {
	const folders = index.folders.map((path) => {
		const trail = path.split("/").filter(Boolean);
		const name = trail.pop() ?? "";
		return toItem({ path, title: name, trail, kind: "dir" }, name);
	});
	const files = index.files.map(({ folder, name, title, kind, exam }) => {
		const parent = index.folders[folder] ?? "";
		return toItem(
			{
				path: `${parent}/${name}`,
				title,
				trail: parent.split("/").filter(Boolean),
				kind,
				exam,
			},
			name,
		);
	});
	return [...folders, ...files];
}

// "sem4" and "semester 4" are how people type the "sem 4" folders.
function toQueryWords(query: string): string[] {
	return query
		.toLowerCase()
		.replace(/\bsem(?:ester)?\s*(\d)/g, "sem $1")
		.split(/\s+/)
		.filter(Boolean);
}

// Whole words beat the start of a word, and an item's own name beats the folders above it.
// A one or two digit number is usually a semester, so it gains nothing from matching the day in a paper's name.
function scoreWord(item: SearchItem, word: string): number {
	if (/^\d{1,2}$/.test(word)) {
		return item.nameWords.includes(word) || item.trailWords.includes(word)
			? 4
			: 1;
	}
	if (item.nameWords.includes(word)) return 8;
	if (item.nameWords.some((w) => w.startsWith(word))) return 5;
	if (item.trailWords.includes(word)) return 4;
	if (item.trailWords.some((w) => w.startsWith(word))) return 2;
	return 1;
}

function scoreItem(item: SearchItem, words: string[]): number {
	const title = item.title.toLowerCase();
	const phrase = words.join(" ");
	const bonus = title === phrase ? 20 : title.startsWith(phrase) ? 10 : 0;
	return words.reduce((sum, word) => sum + scoreWord(item, word), bonus);
}

// Every typed word has to appear somewhere in an item's path or title, in any order.
function searchItems(
	items: readonly SearchItem[],
	query: string,
	limit = 50,
): SearchResults {
	const words = toQueryWords(query);
	if (words.length === 0) return { items: [], total: 0 };

	// Sorting is stable, so equal scores keep the index's order.
	const matches = items
		.filter((item) => words.every((word) => item.text.includes(word)))
		.map((item) => ({ item, score: scoreItem(item, words) }))
		.sort((a, b) => b.score - a.score);
	return {
		items: matches.slice(0, limit).map(({ item }) => item),
		total: matches.length,
	};
}

export type { SearchIndex, SearchIndexFile, SearchItem, SearchResults };
export { prepareSearchItems, SEARCH_INDEX_PATH, searchItems };
