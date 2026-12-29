import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { z } from "astro/zod";
import sharp from "sharp";
import {
	type PaperText,
	paperTextSchema,
	type TextBlock,
} from "@/lib/paper-text";

// The text of "/bca/x.pdf" is at ".text/bca/x.json", with its figures beside it.
export const TEXT_FOLDER = ".text";

const sourceSchema = z.object({ pdf: z.object({ sha256: z.string() }) });

function* allBlocks(text: PaperText): Generator<TextBlock> {
	for (const { body } of text.sections) yield* body;
	for (const { lead = [], body, parts } of text.questions) {
		yield* lead;
		yield* body;
		for (const part of parts) yield* part.body;
	}
}

// Returns undefined when the paper has no text yet. Throws when the text was read from a different version of the PDF.
export async function readPaperText(
	root: string,
	pdfPath: string,
): Promise<PaperText | undefined> {
	const textPath = path.join(
		root,
		TEXT_FOLDER,
		pdfPath.replace(/\.pdf$/i, ".json"),
	);
	let source: string;
	try {
		source = await fs.readFile(textPath, "utf-8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
		throw error;
	}

	const json = JSON.parse(source);
	const pdf = await fs.readFile(path.join(root, pdfPath));
	const hash = createHash("sha256").update(pdf).digest("hex");
	if (sourceSchema.parse(json).pdf.sha256 !== hash) {
		throw new Error("the PDF has changed since its text was read");
	}

	const text = paperTextSchema.parse(json);
	for (const block of allBlocks(text)) {
		if (block.type !== "figure") continue;
		// sharp keeps files it opens itself locked on Windows, so it gets the bytes instead.
		const image = await fs.readFile(
			path.join(path.dirname(textPath), block.image),
		);
		const { width, height } = await sharp(image).metadata();
		Object.assign(block, { width, height });
	}
	return text;
}
