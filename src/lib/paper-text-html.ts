// Turns the light markup in a paper's text into HTML. It runs at build time only, so Temml never reaches the browser.
import temml from "temml";

function escapeHtml(text: string): string {
	return text
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}

// MathML, which screen readers can read. An equation Temml can't parse shows its source instead.
// With `starIsRepeat`, as in papers on formal languages, a star takes no space around it because it isn't a product.
function mathHtml(
	tex: string,
	{ display = false, starIsRepeat = false } = {},
): string {
	const source = starIsRepeat
		? tex.replace(/(?<![\^_\\{])\*/g, "{*}").replaceAll("!=", "\\mathrel{!=}")
		: tex;
	try {
		return temml.renderToString(source, {
			displayMode: display,
			throwOnError: true,
		});
	} catch {
		return `<code>${escapeHtml(tex)}</code>`;
	}
}

// Equations can't wrap, so ones that may be wider than a phone scroll sideways on their own.
const LONG_MATH = 12;

function inlineMathHtml(tex: string, starIsRepeat: boolean): string {
	const html = mathHtml(tex, { starIsRepeat });
	return tex.length > LONG_MATH
		? `<span class="inline-block max-w-full overflow-x-auto align-middle">${html}</span>`
		: html;
}

const INLINE_CODE_OR_MATH = /`[^`\n]+`|(?<!\\)\$(?:\\[\s\S]|[^$\\])+\$/g;

// A private character that marks where a piece of code or an equation was taken out.
const SLOT = "\uE000";

function inlineCodeHtml(code: string): string {
	return `<code class="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">${escapeHtml(code)}</code>`;
}

// Handles $equations$, `code`, **bold**, *italics*, <u>underlines</u>, line breaks and [illegible] gaps. Everything else is escaped.
function inlineHtml(md: string, starIsRepeat = false): string {
	// Code and equations come out first, so bold can wrap around them and their own symbols stay untouched.
	const pieces: string[] = [];
	const text = md.replace(INLINE_CODE_OR_MATH, (piece) => {
		const source = piece.slice(1, -1);
		pieces.push(
			piece.startsWith("`")
				? inlineCodeHtml(source)
				: inlineMathHtml(source, starIsRepeat),
		);
		return SLOT;
	});
	return (
		escapeHtml(text)
			.replace(/\\\$/g, "$")
			// The spaces and stars that rule out a match are powers, as in 2 ** 3, or blanks, as in ***.
			.replace(
				/(?<!\*)\*\*(?![\s*])((?:[^*]|\*(?!\*))+)(?<!\s)\*\*(?!\*)/g,
				"<strong>$1</strong>",
			)
			.replace(/&lt;u&gt;([\s\S]*?)&lt;\/u&gt;/g, "<u>$1</u>")
			.replace(/(?<![\w)\]*])\*([^*\s][^*]*)\*(?![\w(*])/g, "<em>$1</em>")
			.replaceAll(
				"[illegible]",
				'<mark class="bg-marker text-inherit">[unreadable in the scan]</mark>',
			)
			.replace(/\n|&lt;br\s*\/?&gt;/g, "<br>")
			.replaceAll(SLOT, () => pieces.shift() ?? "")
	);
}

export { inlineHtml, mathHtml };
