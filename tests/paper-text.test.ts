import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { codeLanguage } from "@/lib/code-languages";
import { readPaperText } from "@/lib/content/read-paper-text";
import {
	formatMarks,
	groupBySection,
	paperTextSchema,
	questionFacts,
	questionIds,
	toMarkdown,
} from "@/lib/paper-text";
import { inlineHtml, mathHtml } from "@/lib/paper-text-html";

const part = {
	no: "a",
	page: 1,
	marks: 10,
	co: ["CO1"],
	body: [{ type: "text", md: "Explain $n^2$." }],
};

const source = {
	version: 1,
	paper: {
		code: "TCS-409",
		subject: "Algorithms",
		course: "B. TECH.",
		semester: 4,
		time: "Three Hours",
		marks: 100,
	},
	instructions: ["All questions are compulsory."],
	questions: [
		{
			no: "1",
			page: 1,
			marks: 20,
			attempt: 1,
			body: [],
			parts: [
				part,
				{
					...part,
					no: "b",
					or: true,
					body: [
						{
							type: "table",
							head: ["x", "y"],
							rows: [["1", "2\n3"]],
						},
						{
							type: "figure",
							page: 2,
							box: [0, 0, 10, 10],
							alt: "a graph",
							image: "tcs409_midsem_2023-fig1.webp",
						},
					],
				},
			],
		},
	],
};

describe("inlineHtml", () => {
	test("escapes text and keeps the known markup", () => {
		expect(inlineHtml('a < b & "c" <script>')).toBe(
			"a &lt; b &amp; &quot;c&quot; &lt;script&gt;",
		);
		expect(inlineHtml("**bold** *it* <u>line</u>\nnext")).toBe(
			"<strong>bold</strong> <em>it</em> <u>line</u><br>next",
		);
	});

	test("leaves products and pointers alone", () => {
		expect(inlineHtml("a*b*c and int *p, *q")).toBe("a*b*c and int *p, *q");
	});

	test("renders equations and keeps escaped dollars", () => {
		expect(inlineHtml("cost \\$5 and $x$")).toMatch(/^cost \$5 and <math/);
	});

	test("lets only long equations scroll", () => {
		expect(inlineHtml("$n$")).not.toContain("overflow-x-auto");
		expect(inlineHtml("$T(n) = T(n-1) + T(n-2) + n$")).toContain(
			"overflow-x-auto",
		);
	});

	test("bold wraps around equations but leaves powers and blanks alone", () => {
		expect(inlineHtml("**the $n$ A* rule**")).toMatch(
			/^<strong>the <math[\s\S]*<\/math> A\* rule<\/strong>$/,
		);
		const plain = "2 ** 3 ** 2, *args and **kwargs, *** has a *****";
		expect(inlineHtml(plain)).toBe(plain);
	});

	test("shows backticked code as it is", () => {
		const html = inlineHtml("the `<a> *p* $5` tag and $x$");
		expect(html).toContain("&lt;a&gt; *p* $5</code> tag and <math");
	});

	test("marks unreadable places", () => {
		expect(inlineHtml("the [illegible] one")).toContain(
			"[unreadable in the scan]",
		);
	});
});

test("mathHtml shows the source of an equation it can't parse", () => {
	expect(mathHtml("\\frac{<")).toBe("<code>\\frac{&lt;</code>");
});

test("the dot after a printed list label is dropped", () => {
	const list = (md: string) => ({
		...source,
		questions: [
			{
				...source.questions[0],
				body: [{ type: "list", items: [{ label: "(i)", md }] }],
			},
		],
	});
	const md = (text: string) => {
		const [block] = paperTextSchema.parse(list(text)).questions[0].body;
		return block.type === "list" && block.items[0].md;
	};
	expect(md(". Find the sum")).toBe("Find the sum");
	expect(md(".NET is a framework")).toBe(".NET is a framework");
});

test("code gets colors only for known languages", () => {
	expect(codeLanguage("java")).toBe("java");
	expect(codeLanguage("pseudocode")).toBeUndefined();
	expect(codeLanguage("toString")).toBeUndefined();
	expect(codeLanguage(null)).toBeUndefined();
});

describe("formatMarks", () => {
	test("adds the printed split only when it adds up", () => {
		expect(formatMarks({ marks: 10, printedMarks: "6+4" })).toBe(
			"10 marks (6 + 4)",
		);
		expect(formatMarks({ marks: 10, printedMarks: "2x5" })).toBe("10 marks");
		expect(formatMarks({ marks: 1 })).toBe("1 mark");
		expect(formatMarks({})).toBeNull();
	});
});

describe("questions", () => {
	const text = paperTextSchema.parse(source);
	const [question] = text.questions;

	test("lists what a question asks for", () => {
		expect(questionFacts(question)).toEqual(["20 marks", "answer any 1 of 2"]);
	});

	test("groups by section and gives every question its own id", () => {
		const questions = ["A", "A", "B", "B"].map((section, i) => ({
			...question,
			section,
			no: String((i % 2) + 1),
		}));
		questions.push({ ...question, section: "B", no: "2" });
		const sections = ["A", "B"].map((label) => ({ label, body: [] }));

		const groups = groupBySection({ questions, sections });
		expect(groups.map((g) => [g.section?.label, g.questions.length])).toEqual([
			["A", 2],
			["B", 3],
		]);
		expect([...questionIds(questions).values()]).toEqual([
			"sA-q1",
			"sA-q2",
			"sB-q1",
			"sB-q2",
			"sB-q2-2",
		]);
		expect([...questionIds([question]).values()]).toEqual(["q1"]);
	});

	test("writes the paper as Markdown", () => {
		expect(toMarkdown(text, "Algorithms", "https://example.com/a.pdf")).toBe(
			`# Algorithms

B. TECH., Three Hours, 100 marks

PDF: https://example.com/a.pdf

- All questions are compulsory.

## Question 1 (20 marks, answer any 1 of 2)

(a) Explain $n^2$. [10 marks, CO1]

OR

(b)

| x | y |
| --- | --- |
| 1 | 2<br>3 |

[Figure on page 2 of the PDF: a graph]

[10 marks, CO1]
`,
		);
	});
});

test("Markdown keeps columns and code", () => {
	const body = [
		{
			type: "columns",
			rows: [
				["Bubble sort", "A : $n^2$"],
				["Heap sort", "B : $n$"],
			],
		},
		{ type: "code", lang: "c", text: "int a;" },
	];
	const text = paperTextSchema.parse({
		...source,
		questions: [{ ...source.questions[0], body }],
	});
	expect(toMarkdown(text, "Algorithms", "https://example.com/a.pdf")).toContain(
		"Bubble sort    A : $n^2$\nHeap sort    B : $n$\n\n```c\nint a;\n```",
	);
});

describe("readPaperText", () => {
	const pdfPath = "/btech/tcs409_midsem_2023.PDF";
	let root: string;

	async function writeText(sha256: string) {
		await fs.writeFile(
			path.join(root, ".text/btech/tcs409_midsem_2023.json"),
			JSON.stringify({ ...source, pdf: { sha256 } }),
		);
	}

	beforeEach(async () => {
		root = await fs.mkdtemp(path.join(os.tmpdir(), "pyqs-text-"));
		await fs.mkdir(path.join(root, "btech"));
		await fs.mkdir(path.join(root, ".text/btech"), { recursive: true });
		await fs.writeFile(path.join(root, pdfPath), "pdf");
		await sharp({
			create: { width: 30, height: 20, channels: 3, background: "white" },
		})
			.webp()
			.toFile(path.join(root, ".text/btech/tcs409_midsem_2023-fig1.webp"));
	});

	afterEach(async () => {
		await fs.rm(root, { recursive: true, force: true });
	});

	test("reads the text and measures its figures", async () => {
		await writeText(new Bun.CryptoHasher("sha256").update("pdf").digest("hex"));
		const text = await readPaperText(root, pdfPath);
		expect(text?.questions[0].parts[1].body[1]).toEqual({
			type: "figure",
			page: 2,
			alt: "a graph",
			image: "tcs409_midsem_2023-fig1.webp",
			width: 30,
			height: 20,
		});
	});

	test("refuses text read from another version of the PDF", async () => {
		await writeText("0".repeat(64));
		expect(readPaperText(root, pdfPath)).rejects.toThrow("has changed");
	});

	test("returns nothing for a paper without text", async () => {
		expect(await readPaperText(root, pdfPath)).toBeUndefined();
	});
});
