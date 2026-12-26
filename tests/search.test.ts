import { describe, expect, test } from "bun:test";
import type { FsEntry } from "@/lib/content/schema";
import { createSearchIndex } from "@/lib/create-search-index";
import { parsePyqName } from "@/lib/pyqs";
import { prepareSearchItems, searchItems } from "@/lib/search";

function dir(path: string): FsEntry {
	const parts = path.split("/").filter(Boolean);
	return {
		type: "dir",
		name: parts.at(-1) ?? "",
		path,
		parentPath: `/${parts.slice(0, -1).join("/")}`,
		directories: [],
		files: [],
	};
}

function file(path: string, title?: string): FsEntry {
	const name = path.split("/").at(-1) ?? "";
	const extension = name.slice(name.lastIndexOf("."));
	return {
		type: "file",
		kind: extension === ".pdf" ? "pdf" : "doc",
		name,
		path,
		parentPath: path.slice(0, path.lastIndexOf("/")),
		extension,
		title,
		pyq: parsePyqName(name.slice(0, -extension.length)) ?? undefined,
	};
}

const algo = "/btech/CSE/sem 4/design and analysis of algorithms";
const index = createSearchIndex([
	dir("/"),
	dir(algo),
	dir("/btech/CSE/sem 4"),
	dir("/btech"),
	dir("/btech/CSE"),
	dir(`${algo}/end`),
	dir("/bca/sem 1/python"),
	dir("/bca/sem 2/advanced python"),
	file(`${algo}/end/tcs409_endsem_2022_jun.pdf`),
	file(`${algo}/end/tcs409_endsem_2024_jun.pdf`),
	file(`${algo}/tcs409_midsem_2024_mar_4.pdf`),
	file("/btech/syllabus.md", "Course syllabus"),
	file("/readme.md", "Read me"),
]);
const items = prepareSearchItems(index);
const find = (query: string) =>
	searchItems(items, query).items.map((item) => item.path);

describe("createSearchIndex", () => {
	test("lists shallow folders first and leaves out the root", () => {
		expect(index.folders[0]).toBe("/btech");
		expect(index.folders).not.toContain("/");
		expect(index.folders).toHaveLength(7);
	});

	test("lists newest papers first, then other files", () => {
		expect(index.files.map((f) => f.name)).toEqual([
			"tcs409_endsem_2024_jun.pdf",
			"tcs409_midsem_2024_mar_4.pdf",
			"tcs409_endsem_2022_jun.pdf",
			"syllabus.md",
			"readme.md",
		]);
	});

	test("survives JSON", () => {
		expect(prepareSearchItems(JSON.parse(JSON.stringify(index)))).toEqual(
			items,
		);
	});
});

describe("searchItems", () => {
	test("matches every word in any order and puts the subject folder first", () => {
		expect(find("cse 4 algo")[0]).toBe(algo);
		expect(find("algo 4 CSE")).toEqual(find("cse 4 algo"));
		expect(find("cse 4 python")).toEqual([]);
	});

	test("finds papers by code, exam and year", () => {
		expect(find("tcs409 endsem 2022")).toEqual([
			`${algo}/end/tcs409_endsem_2022_jun.pdf`,
		]);
		expect(find("tcs409 mid sem")).toEqual([
			`${algo}/tcs409_midsem_2024_mar_4.pdf`,
		]);
	});

	test("puts the newest of equal papers first", () => {
		expect(find("tcs409 end")).toEqual([
			`${algo}/end/tcs409_endsem_2024_jun.pdf`,
			`${algo}/end/tcs409_endsem_2022_jun.pdf`,
		]);
	});

	test("puts an exact name first", () => {
		expect(find("python")).toEqual([
			"/bca/sem 1/python",
			"/bca/sem 2/advanced python",
		]);
	});

	test.each(["btech sem4", "btech semester 4", "btech sem 4"])(
		"understands %s",
		(query) => {
			expect(find(query)[0]).toBe("/btech/CSE/sem 4");
		},
	);

	test("finds docs by title, including ones in the root", () => {
		expect(find("course")).toEqual(["/btech/syllabus.md"]);
		expect(find("read me")).toEqual(["/readme.md"]);
	});

	test("returns nothing for an empty query and counts past the limit", () => {
		expect(searchItems(items, "  ")).toEqual({ items: [], total: 0 });
		const { items: shown, total } = searchItems(items, "btech", 2);
		expect(shown).toHaveLength(2);
		expect(total).toBe(9);
	});
});
