// Page titles, descriptions and breadcrumb data for search engines. No astro:* imports, so the tests can use it.
import type { DirEntry, FileEntry } from "@/lib/content/schema";
import { displayName, isPyqFile } from "@/lib/content/schema";
import { EXAM_TYPE_LABELS, EXAM_TYPES } from "@/lib/exam-types";
import { formatPyqExam, type PyqData } from "@/lib/pyqs";
import { toTitleCase } from "@/utils/string";

type Crumb = { name: string; path: string };
type PageMeta = { title: string; description: string };

const UNIVERSITY = "Graphic Era Hill University (GEHU)";
const MAX_DESCRIPTION = 160;

// Programs whose folder name isn't already how students write them in capitals.
const PROGRAM_NAMES: Record<string, string> = {
	"b pharma": "B Pharma",
	"bcom h": "BCom (H)",
	"bsc animation": "BSc Animation",
	"bsc hm": "BSc HM",
	"bsc nursing": "BSc Nursing",
	btech: "BTech",
	"diploma engineering": "Diploma Engineering",
	mtech: "MTech",
};

// Folders that sort papers rather than name a subject.
const GROUP_NAMES: Record<string, string> = {
	common: "Common",
	end: "End Sem",
	mid: "Mid Sem",
	old: "Old",
	others: "Other",
};

const STAGE = /^(?:sem|year) \d+$/i;
const MINOR_WORDS = /\b(?:and|by|for|in|of|on|the|to|using|with)\b/gi;

// "data science and nlp" becomes "Data Science and NLP". Short names and words without vowels are abbreviations.
function formatSubject(name: string): string {
	if (/^[a-z]{1,3}$/i.test(name)) return name.toUpperCase();
	const titled = toTitleCase(name)
		.replace(/\b[^\W\d_aeiouy]+\b/gi, (word) => word.toUpperCase())
		.replace(MINOR_WORDS, (word) => word.toLowerCase());
	return titled.charAt(0).toUpperCase() + titled.slice(1);
}

function formatSegment(name: string, index: number): string {
	if (index === 0) return PROGRAM_NAMES[name] ?? name.toUpperCase();
	if (STAGE.test(name)) return toTitleCase(name);
	return GROUP_NAMES[name.toLowerCase()] ?? formatSubject(name);
}

function splitPath(path: string): string[] {
	return path.split("/").filter(Boolean);
}

type Place = {
	// Program, branch and semester, such as "BTech CSE Sem 3".
	course: string;
	subject?: string;
	// Sorting folders below the course, such as "Mid Sem Old".
	groups: string;
};

function describeFolder(path: string): Place {
	const segments = splitPath(path);
	const lastStage = segments.findLastIndex((name) => STAGE.test(name));
	const courseLength =
		lastStage === -1 ? Math.min(segments.length, 1) : lastStage + 1;
	const rest = segments.slice(courseLength);
	const isGroup = (name: string) => name.toLowerCase() in GROUP_NAMES;
	const subject = rest.findLast((name) => !isGroup(name));

	return {
		course: segments
			.slice(0, courseLength)
			.map((name, index) =>
				index > 0 && !STAGE.test(name)
					? name.toUpperCase()
					: formatSegment(name, index),
			)
			.join(" "),
		// Without a semester above it, the folder is a branch such as BTech CSE.
		subject:
			subject && lastStage === -1
				? subject.toUpperCase()
				: subject && formatSubject(subject),
		groups: rest
			.filter(isGroup)
			.map((name) => GROUP_NAMES[name.toLowerCase()])
			.join(" "),
	};
}

// Cuts at a word so search results don't end mid-word.
function clip(text: string, max = MAX_DESCRIPTION): string {
	if (text.length <= max) return text;
	const cut = text.slice(0, max - 1);
	return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:]+$/, "")}…`;
}

function words(...parts: (string | null | undefined | false)[]): string {
	return parts.filter(Boolean).join(" ");
}

function dirMeta(dir: DirEntry): PageMeta {
	const { course, subject, groups } = describeFolder(dir.path);
	const title = subject
		? `${words(subject, groups)} Question Papers, ${course}`
		: `${words(course, groups)} Previous Year Question Papers`;

	const papers = dir.files.filter(isPyqFile);
	const place = subject ? `${subject}, ${course}` : course;
	let details: string;
	if (papers.length > 0) {
		const years = papers.map(({ pyq }) => pyq.year);
		const [from, to] = [Math.min(...years), Math.max(...years)];
		const exams = EXAM_TYPES.filter((type) =>
			papers.some(({ pyq }) => pyq.type === type),
		).map((type) => EXAM_TYPE_LABELS[type]);
		const count = `${papers.length} ${papers.length === 1 ? "paper" : "papers"}`;
		details = `${count} from ${from === to ? from : `${from} to ${to}`} (${exams.join(", ")}). Read online or download the PDF.`;
	} else {
		const depth = splitPath(dir.path).length;
		const names = dir.directories
			.map(({ name }) => formatSegment(name, depth))
			.sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
		details = names.length > 0 ? `Browse ${names.join(", ")}.` : "";
	}

	return {
		title,
		description: clip(
			words(
				`${words(place, groups)} previous year question papers from ${UNIVERSITY}.`,
				details,
			),
		),
	};
}

// The date as people write it, such as "15 Mar 2024".
function formatMonthYear({ date, month, year }: PyqData): string {
	const monthName =
		month &&
		new Date(Date.UTC(2000, month - 1)).toLocaleString("en", {
			month: "short",
			timeZone: "UTC",
		});
	return words(date ? String(date) : null, monthName || null, String(year));
}

function paperMeta(file: FileEntry & { pyq: PyqData }): PageMeta {
	const { pyq } = file;
	const { course, subject } = describeFolder(file.parentPath);
	const codes = pyq.subjects
		.map(({ subject_code, specialization_code }) =>
			words(subject_code.toUpperCase(), specialization_code),
		)
		.join(", ");
	const exam = formatPyqExam(pyq).replace("BACK", "Back");
	const name = words(
		subject ? `${subject} (${codes})` : codes,
		exam,
		formatMonthYear(pyq),
		pyq.set && `Set ${pyq.set}`,
	);
	return {
		title: `${name} Question Paper`,
		description: clip(
			`${name} question paper for ${course} at ${UNIVERSITY}. Read it online or download the PDF.`,
		),
	};
}

function fileMeta(file: FileEntry): PageMeta {
	if (isPyqFile(file)) return paperMeta(file);
	const name = displayName(file);
	const { course } = describeFolder(file.parentPath);
	return {
		title: name,
		description: clip(
			`${name}${course && `, for ${course} students`} at ${UNIVERSITY}.`,
		),
	};
}

// Every folder from the home page down to the path. A file's own name isn't part of it.
function folderCrumbs(path: string): Crumb[] {
	const segments = splitPath(path);
	return [
		{ name: "Home", path: "/" },
		...segments.map((name, index) => ({
			name: formatSegment(name, index),
			path: `/${segments.slice(0, index + 1).join("/")}/`,
		})),
	];
}

// schema.org data that lets search results show the path to a page.
function breadcrumbList(crumbs: Crumb[], toUrl: (path: string) => string) {
	return {
		"@context": "https://schema.org",
		"@type": "BreadcrumbList",
		itemListElement: crumbs.map(({ name, path }, index) => ({
			"@type": "ListItem",
			position: index + 1,
			name,
			item: toUrl(path),
		})),
	};
}

// JSON for an inline script. Escaping "<" keeps a value from closing the script early.
function toJsonLd(data: unknown): string {
	return JSON.stringify(data).replaceAll("<", "\\u003c");
}

export type { Crumb, PageMeta };
export { breadcrumbList, dirMeta, fileMeta, folderCrumbs, toJsonLd };
