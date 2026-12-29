import type { PaperText } from "@/lib/paper-text";
import type { DirEntry, FileEntry, RelatedFile } from "./schema";

// Returns false to skip the directory and everything inside it.
type DirectoryRule = (entry: DirEntry) => boolean;

// Returns the entry to store, possibly with extra data such as `pyq`, or null to skip the file.
type FileRule = (entry: FileEntry) => FileEntry | null;

// Picks files from the same folder to link from a file's page. `siblings` leaves out the file itself.
type RelatedRule = (entry: FileEntry, siblings: FileEntry[]) => RelatedFile[];

// Reads the text kept for a file, if there is any. `root` is the folder the loader walks.
type TextRule = (
	entry: FileEntry,
	root: string,
) => Promise<PaperText | undefined>;

type LoaderRules = {
	directory?: DirectoryRule;
	// Keyed by lower-case extension such as ".pdf". The "*" rule matches any other extension.
	file?: Record<string, FileRule>;
	related?: RelatedRule;
	text?: TextRule;
};

function acceptDirectory(entry: DirEntry, rules?: LoaderRules): boolean {
	return rules?.directory?.(entry) ?? true;
}

function processFile(entry: FileEntry, rules?: LoaderRules): FileEntry | null {
	const rule = rules?.file?.[entry.extension] ?? rules?.file?.["*"];
	return rule ? rule(entry) : entry;
}

// Adds the related files, if the rule finds any.
function withRelated(
	entry: FileEntry,
	files: FileEntry[],
	rules?: LoaderRules,
): FileEntry {
	const siblings = files.filter((file) => file.path !== entry.path);
	const related = rules?.related?.(entry, siblings) ?? [];
	return related.length > 0 ? { ...entry, related } : entry;
}

export type { DirectoryRule, FileRule, LoaderRules, RelatedRule, TextRule };
export { acceptDirectory, processFile, withRelated };
