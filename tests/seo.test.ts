import { describe, expect, test } from "bun:test";
import type { DirEntry, FileEntry } from "@/lib/content/schema";
import { parsePyqName } from "@/lib/pyqs";
import {
	breadcrumbList,
	dirMeta,
	fileMeta,
	folderCrumbs,
	toJsonLd,
} from "@/lib/seo";

function paper(parentPath: string, name: string): FileEntry {
	const pyq = parsePyqName(name);
	if (!pyq) throw new Error(`not a valid PYQ name: ${name}`);
	return {
		type: "file",
		kind: "pdf",
		name,
		path: `${parentPath}${name}.pdf`,
		parentPath,
		extension: ".pdf",
		pyq,
	};
}

function dir(path: string, extra: Partial<DirEntry> = {}): DirEntry {
	const name = path.split("/").at(-2) ?? "";
	return {
		type: "dir",
		name,
		path,
		parentPath: "/",
		directories: [],
		files: [],
		...extra,
	};
}

describe("fileMeta", () => {
	test.each([
		[
			"/mtech/sem 3/soft computing/",
			"mcs401_midsem_2025_mar",
			"Soft Computing (MCS401) Mid Sem Mar 2025 Question Paper",
		],
		[
			"/b pharma/sem 3/",
			"bp301_T_sessional_2_2025_oct",
			"BP301 T Sessional 2 Oct 2025 Question Paper",
		],
		[
			"/btech/CSE/sem 4/java programming/OTHERS/advanced java programming/end/",
			"tcs603_endsem_back_2018_setA",
			"Advanced Java Programming (TCS603) End Sem Back 2018 Set A Question Paper",
		],
		[
			"/btech/CSE/sem 6/software engineering/end/",
			"tcs611_endsem_2026_may_18",
			"Software Engineering (TCS611) End Sem 18 May 2026 Question Paper",
		],
	])("names the paper in %s%s", (parentPath, name, title) => {
		expect(fileMeta(paper(parentPath, name)).title).toBe(title);
	});

	test("the description names the course and the university", () => {
		const { description } = fileMeta(
			paper("/btech/CSE/sem 6/software engineering/end/", "tcs611_endsem_2023"),
		);
		expect(description).toContain("for BTech CSE Sem 6 at");
		expect(description.length).toBeLessThanOrEqual(160);
	});

	test("uses a doc's own title", () => {
		const { pyq, ...file } = paper("/bca/sem 1/", "tcs101_midsem_2023");
		const doc: FileEntry = { ...file, kind: "doc", title: "How to Study" };
		expect(fileMeta(doc).title).toBe("How to Study");
	});
});

describe("dirMeta", () => {
	test.each([
		["/bca/", "BCA Previous Year Question Papers"],
		["/bca/sem 3/", "BCA Sem 3 Previous Year Question Papers"],
		["/bca/sem 3/iot/", "IOT Question Papers, BCA Sem 3"],
		["/bca/sem 3/iot/mid/", "IOT Mid Sem Question Papers, BCA Sem 3"],
		["/bca/sem 3/iot/mid/OLD/", "IOT Mid Sem Old Question Papers, BCA Sem 3"],
		["/btech/CSE/", "CSE Question Papers, BTech"],
		[
			"/btech/Year 1/common/",
			"BTech Year 1 Common Previous Year Question Papers",
		],
		[
			"/mtech/sem 2/data science and nlp/",
			"Data Science and NLP Question Papers, MTech Sem 2",
		],
	])("%s", (path, title) => {
		expect(dirMeta(dir(path)).title).toBe(title);
	});

	test("the description sums up the papers", () => {
		const path = "/bca/sem 3/iot/";
		const files = ["tbc505_endsem_2023_jan", "tbc505_midsem_2021"].map((name) =>
			paper(path, name),
		);
		expect(dirMeta(dir(path, { files })).description).toContain(
			"2 papers from 2021 to 2023 (Mid Sem, End Sem).",
		);
	});

	test("long folder lists are cut at a word", () => {
		const directories = Array.from({ length: 40 }, (_, i) => ({
			type: "dir" as const,
			name: `subject ${i}`,
			path: `/bca/sem 3/subject ${i}/`,
			parentPath: "/bca/sem 3/",
		}));
		const { description } = dirMeta(dir("/bca/sem 3/", { directories }));
		expect(description.length).toBeLessThanOrEqual(160);
		expect(description).toEndWith("…");
	});
});

describe("breadcrumbs", () => {
	test("list every folder from the home page", () => {
		expect(folderCrumbs("/btech/CSE/sem 3/")).toEqual([
			{ name: "Home", path: "/" },
			{ name: "BTech", path: "/btech/" },
			{ name: "CSE", path: "/btech/CSE/" },
			{ name: "Sem 3", path: "/btech/CSE/sem 3/" },
		]);
		expect(folderCrumbs("/")).toHaveLength(1);
	});

	test("become schema.org list items", () => {
		const list = breadcrumbList(folderCrumbs("/bca/"), (path) => `x:${path}`);
		expect(list.itemListElement[1]).toEqual({
			"@type": "ListItem",
			position: 2,
			name: "BCA",
			item: "x:/bca/",
		});
	});

	test("can't close the script they sit in", () => {
		expect(toJsonLd({ name: "</script>" })).not.toContain("<");
	});
});
