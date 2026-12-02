// Starred files live in the browser's localStorage, so they stay on one device.
// Each entry keeps what a card needs to show, so the home page can list them without the content store.

import {
	EXAM_TYPE_LABELS,
	EXAM_TYPES,
	type ExamTag,
	isExamType,
} from "./exam-types";

type StarredFile = {
	// The file's site path, such as "/bca/sem 1/bca101_endsem_2024.pdf".
	path: string;
	title: string;
	exam?: ExamTag;
	// Older versions saved the exam as one string, such as "End Sem • 2024 Dec".
	detail?: string;
	// When it was starred, in milliseconds since the epoch.
	starredAt: number;
};

const STARRED_KEY = "pyqs-starred";

function isExamTag(value: unknown): value is ExamTag {
	if (typeof value !== "object" || value === null) return false;
	const tag = value as Record<string, unknown>;
	return (
		isExamType(tag.type) &&
		typeof tag.label === "string" &&
		typeof tag.date === "string"
	);
}

// The exam tag for a starred file, read from the old detail string for stars saved before tags existed.
function starredExam(file: StarredFile): ExamTag | null {
	if (file.exam) return file.exam;
	if (!file.detail) return null;
	const [label, date = ""] = file.detail.split(" • ");
	const type = EXAM_TYPES.find((t) => label.startsWith(EXAM_TYPE_LABELS[t]));
	return type ? { type, label, date } : null;
}

function isStarredFile(value: unknown): value is StarredFile {
	if (typeof value !== "object" || value === null) return false;
	const file = value as Record<string, unknown>;
	return (
		typeof file.path === "string" &&
		typeof file.title === "string" &&
		(file.exam === undefined || isExamTag(file.exam)) &&
		(file.detail === undefined || typeof file.detail === "string") &&
		typeof file.starredAt === "number"
	);
}

// Ignores anything malformed, since another version of the site may have written the value.
function parseStarred(raw: string | null): StarredFile[] {
	if (!raw) return [];
	try {
		const value: unknown = JSON.parse(raw);
		if (!Array.isArray(value)) return [];
		const seen = new Set<string>();
		return value.filter((file): file is StarredFile => {
			if (!isStarredFile(file) || seen.has(file.path)) return false;
			seen.add(file.path);
			return true;
		});
	} catch {
		return [];
	}
}

// Newest first, so a file starred just now leads the list. Unstarring drops every copy of the path.
function toggleStarred(
	files: readonly StarredFile[],
	file: Omit<StarredFile, "starredAt">,
	now: number,
): StarredFile[] {
	if (files.some((f) => f.path === file.path)) {
		return files.filter((f) => f.path !== file.path);
	}
	return [{ ...file, starredAt: now }, ...files];
}

// The folders a file sits in, such as ["b pharma", "sem 2", "biochemistry"].
function folderTrail(path: string): string[] {
	return path.split("/").filter(Boolean).slice(0, -1);
}

export type { StarredFile };
export { folderTrail, parseStarred, STARRED_KEY, starredExam, toggleStarred };
