import {
	displayName,
	type FileEntry,
	type FsEntry,
} from "@/lib/content/schema";
import { comparePyqs, formatPyqSubjects, pyqExamTag } from "@/lib/pyqs";
import type { SearchIndex, SearchIndexFile } from "@/lib/search";

function depth(path: string): number {
	return path.split("/").filter(Boolean).length;
}

function comparePaths(a: { path: string }, b: { path: string }): number {
	return a.path.localeCompare(b.path, "en", { numeric: true });
}

// Newest papers first, then other files by path.
function compareFiles(a: FileEntry, b: FileEntry): number {
	if (a.pyq && b.pyq) return comparePyqs(b.pyq, a.pyq) || comparePaths(a, b);
	if (a.pyq || b.pyq) return a.pyq ? -1 : 1;
	return comparePaths(a, b);
}

function createSearchIndex(entries: readonly FsEntry[]): SearchIndex {
	const folders = entries
		.filter((entry) => entry.type === "dir" && depth(entry.path) > 0)
		.sort((a, b) => depth(a.path) - depth(b.path) || comparePaths(a, b))
		.map((entry) => `/${entry.path.split("/").filter(Boolean).join("/")}`);
	const folderIds = new Map(folders.map((path, i) => [path, i]));

	const files = entries
		.filter((entry) => entry.type === "file")
		.sort(compareFiles)
		.map((file): SearchIndexFile => {
			const parts = file.path.split("/").filter(Boolean);
			const name = parts.pop() ?? file.name;
			return {
				folder: folderIds.get(`/${parts.join("/")}`) ?? -1,
				name,
				title: file.pyq ? formatPyqSubjects(file.pyq) : displayName(file),
				kind: file.kind,
				exam: file.pyq && pyqExamTag(file.pyq),
			};
		});

	return { folders, files };
}

export { createSearchIndex };
