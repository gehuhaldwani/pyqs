import { z } from "astro/zod";
import { paperTextSchema } from "@/lib/paper-text";
import { type PyqData, pyqDataSchema } from "@/lib/pyqs";

// The types below are inferred from these schemas, so change the schemas, not the types.

const baseSchema = z.object({
	name: z.string(),
	path: z.string(),
	parentPath: z.string(),
});

// Loader rules set the kind. "file" is the fallback, and its page is a download link.
export const FILE_KINDS = ["file", "pdf", "doc"] as const;

// Another file to read next, with just enough to link to it.
const relatedFileSchema = z.object({
	name: z.string(),
	path: z.string(),
	title: z.string().optional(),
	pyq: pyqDataSchema.optional(),
});

const fileSchema = baseSchema.extend({
	type: z.literal("file"),
	kind: z.enum(FILE_KINDS),
	extension: z.string(),
	// From a markdown file's frontmatter.
	title: z.string().optional(),
	// Set for files whose name follows the PYQ naming scheme.
	pyq: pyqDataSchema.optional(),
	// Set by the loader's related rule on the file's own page, not in its folder's listing.
	related: z.array(relatedFileSchema).optional(),
	// The paper as text, set by the loader's text rule on the file's own page only.
	text: paperTextSchema.optional(),
});

// How a parent directory lists a child, without the child's contents.
const dirSummarySchema = baseSchema.extend({
	type: z.literal("dir"),
});

const dirSchema = dirSummarySchema.extend({
	directories: z.array(dirSummarySchema),
	files: z.array(fileSchema),
});

export const fsEntrySchema = z.discriminatedUnion("type", [
	dirSchema,
	fileSchema,
]);

export type FileKind = (typeof FILE_KINDS)[number];
export type FileEntry = z.infer<typeof fileSchema>;
export type RelatedFile = z.infer<typeof relatedFileSchema>;
export type DirSummary = z.infer<typeof dirSummarySchema>;
export type DirEntry = z.infer<typeof dirSchema>;
export type FsEntry = z.infer<typeof fsEntrySchema>;
export type PyqFileEntry = FileEntry & { pyq: PyqData };

export function isPyqFile(file: FileEntry): file is PyqFileEntry {
	return file.pyq !== undefined;
}

export function displayName(file: Pick<FileEntry, "name" | "title">): string {
	return file.title ?? file.name;
}
