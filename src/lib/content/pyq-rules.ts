import { comparePyqs, parsePyqName } from "@/lib/pyqs";
import { readPaperText } from "./read-paper-text";
import type { LoaderRules } from "./rules";
import { isPyqFile } from "./schema";

// README.md documents the content repository and is not archive content.
const HIDDEN_MARKDOWN = new Set(["readme"]);

const MAX_RELATED = 8;

// Keeps PDFs that follow the naming scheme, and every markdown file except README as a doc.
// Everything else is skipped.
export const pyqRules: LoaderRules = {
	file: {
		".pdf": (entry) => {
			const pyq = parsePyqName(entry.name);
			return pyq ? { ...entry, kind: "pdf", pyq } : null;
		},
		".md": (entry) =>
			HIDDEN_MARKDOWN.has(entry.name.toLowerCase())
				? null
				: { ...entry, kind: "doc" },
		"*": () => null,
	},
	// The newest other papers in the folder.
	related: (entry, siblings) =>
		isPyqFile(entry)
			? siblings
					.filter(isPyqFile)
					.toSorted((a, b) => comparePyqs(b.pyq, a.pyq))
					.slice(0, MAX_RELATED)
					.map(({ name, path, pyq }) => ({ name, path, pyq }))
			: [],
	text: (entry, root) => readPaperText(root, entry.path),
};
