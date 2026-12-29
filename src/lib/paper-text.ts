// The text read from a paper's scan, kept as JSON beside the papers. No astro:* imports, so the tests can use it.
import { z } from "astro/zod";

const figureSchema = z.object({
	type: z.literal("figure"),
	page: z.number().int(),
	alt: z.string(),
	image: z.string(),
	// The loader measures the picture so the page can keep room for it.
	width: z.number().int().optional(),
	height: z.number().int().optional(),
});

const blockSchema = z.discriminatedUnion("type", [
	z.object({ type: z.literal("text"), md: z.string() }),
	z.object({ type: z.literal("math"), tex: z.string() }),
	z.object({
		type: z.literal("list"),
		items: z.array(
			z.object({
				label: z.string(),
				// Papers that print "(i)." leave the dot at the start of the item.
				md: z.string().transform((md) => md.replace(/^\.\s+/, "")),
				marks: z.number().optional(),
			}),
		),
	}),
	z.object({
		type: z.literal("table"),
		head: z.array(z.string()),
		rows: z.array(z.array(z.string())),
	}),
	// Printed side by side without rules, as in a match-the-columns question.
	z.object({
		type: z.literal("columns"),
		rows: z.array(z.array(z.string())),
	}),
	z.object({
		type: z.literal("code"),
		lang: z.string().nullish(),
		text: z.string(),
	}),
	figureSchema,
]);

const partSchema = z.object({
	no: z.string(),
	page: z.number().int(),
	// Set when this part is printed as an alternative to the one before it.
	or: z.boolean().optional(),
	marks: z.number().nullish(),
	printedMarks: z.string().nullish(),
	co: z.array(z.string()).optional(),
	body: z.array(blockSchema),
});

const questionSchema = partSchema.omit({ or: true }).extend({
	section: z.string().nullish(),
	// How many parts to answer.
	attempt: z.number().int().nullish(),
	// Directions printed above a group of questions, stored on the first of them.
	lead: z.array(blockSchema).optional(),
	parts: z.array(partSchema),
});

const paperTextSchema = z.object({
	paper: z.object({
		code: z.string(),
		subject: z.string(),
		course: z.string().nullish(),
		semester: z.number().int().nullish(),
		time: z.string().nullish(),
		marks: z.number().nullish(),
	}),
	instructions: z.array(z.string()),
	sections: z
		.array(
			z.object({
				label: z.string(),
				title: z.string().nullish(),
				heading: z.string().nullish(),
				body: z.array(blockSchema),
			}),
		)
		.default([]),
	questions: z.array(questionSchema),
});

type PaperText = z.infer<typeof paperTextSchema>;
type TextBlock = z.infer<typeof blockSchema>;
type TextQuestion = z.infer<typeof questionSchema>;
type TextSection = PaperText["sections"][number];

function plural(count: number, word: string): string {
	return `${count} ${word}${count === 1 ? "" : "s"}`;
}

// Adds the split a paper prints beside its marks, so "6+4" gives "10 marks (6 + 4)".
function formatMarks({
	marks,
	printedMarks,
}: Pick<TextQuestion, "marks" | "printedMarks">): string | null {
	if (!marks) return null;
	const isSplit = /^\d+(\s*[,+]\s*\d+)+$/.test(printedMarks ?? "");
	const shares = isSplit ? (printedMarks ?? "").split(/[,+]/).map(Number) : [];
	const adds = shares.reduce((sum, n) => sum + n, 0) === marks;
	return `${plural(marks, "mark")}${adds ? ` (${shares.join(" + ")})` : ""}`;
}

function questionFacts(question: TextQuestion): string[] {
	const { attempt, parts, co = [] } = question;
	return [
		formatMarks(question),
		attempt ? `answer any ${attempt} of ${parts.length}` : null,
		...co,
	].filter((fact) => fact !== null);
}

function sectionTitle({ label, title, heading }: TextSection): string {
	return heading || `Section ${label}${title ? `: ${title}` : ""}`;
}

type QuestionGroup = { section?: TextSection; questions: TextQuestion[] };

// Splits the questions wherever the printed section changes.
function groupBySection({
	questions,
	sections,
}: Pick<PaperText, "questions" | "sections">): QuestionGroup[] {
	const groups: QuestionGroup[] = [];
	for (const question of questions) {
		const section = sections.find(({ label }) => label === question.section);
		const last = groups.at(-1);
		if (last && last.section === section) last.questions.push(question);
		else groups.push({ section, questions: [question] });
	}
	return groups;
}

// An id for each question, such as "q3". Numbers can start again in each section, so repeats get the section and then a counter.
function questionIds(questions: TextQuestion[]): Map<TextQuestion, string> {
	const repeats =
		new Set(questions.map(({ no }) => no)).size < questions.length;
	const used = new Set<string>();
	const ids = new Map<TextQuestion, string>();
	for (const question of questions) {
		const section = repeats && question.section ? `s${question.section}-` : "";
		const base = `${section}q${question.no}`.replace(/[^\w-]+/g, "-");
		let id = base;
		for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
		used.add(id);
		ids.set(question, id);
	}
	return ids;
}

function blocksToMarkdown(blocks: TextBlock[]): string {
	return blocks
		.map((block) => {
			switch (block.type) {
				case "text":
					return block.md;
				case "math":
					return `$$${block.tex}$$`;
				case "list":
					return block.items
						.map(
							({ label, md, marks }) =>
								`${label} ${md.replaceAll("\n", " ")}${marks ? ` [${plural(marks, "mark")}]` : ""}`,
						)
						.join("\n");
				case "table": {
					const row = (cells: string[]) =>
						`| ${cells.map((cell) => cell.replaceAll("\n", "<br>")).join(" | ")} |`;
					return [
						row(block.head),
						row(block.head.map(() => "---")),
						...block.rows.map(row),
					].join("\n");
				}
				case "columns":
					return block.rows.map((row) => row.join("    ")).join("\n");
				case "code":
					return `\`\`\`${block.lang ?? ""}\n${block.text}\n\`\`\``;
				case "figure":
					return `[Figure on page ${block.page} of the PDF: ${block.alt}]`;
				default:
					return "";
			}
		})
		.join("\n\n");
}

// The whole paper as Markdown with LaTeX equations, to paste into an AI tool or notes.
function toMarkdown(text: PaperText, title: string, pdfUrl: string): string {
	const { course, time, marks } = text.paper;
	const about = [course, time, marks ? plural(marks, "mark") : null];
	const lines = [
		`# ${title}`,
		about.filter(Boolean).join(", "),
		`PDF: ${pdfUrl}`,
		text.instructions.map((line) => `- ${line}`).join("\n"),
	];
	for (const { section, questions } of groupBySection(text)) {
		if (section) {
			lines.push(`## ${sectionTitle(section)}`, blocksToMarkdown(section.body));
		}
		for (const question of questions) {
			const facts = questionFacts(question).join(", ");
			lines.push(
				blocksToMarkdown(question.lead ?? []),
				`${section ? "###" : "##"} Question ${question.no}${facts ? ` (${facts})` : ""}`,
				blocksToMarkdown(question.body),
			);
			for (const part of question.parts) {
				const facts = [formatMarks(part), ...(part.co ?? [])].filter(Boolean);
				if (part.or) lines.push("OR");
				// Tables, code and equations only work as Markdown on lines of their own.
				const [first, last] = [part.body.at(0), part.body.at(-1)];
				const note = facts.length > 0 ? `[${facts.join(", ")}]` : "";
				lines.push(
					[
						`(${part.no})`,
						first?.type === "text" ? " " : "\n\n",
						blocksToMarkdown(part.body),
						last?.type === "text" ? " " : "\n\n",
						note,
					]
						.join("")
						.trim(),
				);
			}
		}
	}
	return `${lines.filter(Boolean).join("\n\n")}\n`;
}

export type { PaperText, TextBlock, TextQuestion };
export {
	formatMarks,
	groupBySection,
	paperTextSchema,
	plural,
	questionFacts,
	questionIds,
	sectionTitle,
	toMarkdown,
};
