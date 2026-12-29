import { describe, expect, test } from "bun:test";
import {
	applyTrailingSlash,
	EXTERNAL_LINK_ATTRIBUTES,
	encodePath,
	githubRawUrl,
	joinBase,
	newIssueUrl,
	pdfThumbnailPath,
	sitemapIndexUrl,
	uploaderUrl,
} from "@/utils/url";

describe("joinBase", () => {
	test.each([
		["/pyqs/", "/about", "/pyqs/about"],
		["/pyqs/", "about", "/pyqs/about"],
		["/pyqs", "/about", "/pyqs/about"],
		["/pyqs/", "", "/pyqs/"],
		["/pyqs/", "/", "/pyqs/"],
		["/", "/logo.png", "/logo.png"],
		["/", "", "/"],
	])("joinBase(%p, %p) -> %p", (base, path, expected) => {
		expect(joinBase(base, path)).toBe(expected);
	});
});

describe("applyTrailingSlash", () => {
	test.each([
		["/pyqs/about", "always", "/pyqs/about/"],
		["/pyqs/about/", "always", "/pyqs/about/"],
		["/pyqs/about/", "never", "/pyqs/about"],
		["/pyqs/about", "never", "/pyqs/about"],
		["/", "never", "/"],
		["/pyqs/about", "ignore", "/pyqs/about"],
		["/pyqs/about/", "ignore", "/pyqs/about/"],
	] as const)("applyTrailingSlash(%p, %p) -> %p", (url, mode, expected) => {
		expect(applyTrailingSlash(url, mode)).toBe(expected);
	});
});

describe("EXTERNAL_LINK_ATTRIBUTES", () => {
	test("opens in a new tab without giving the target window.opener", () => {
		expect(EXTERNAL_LINK_ATTRIBUTES).toEqual({
			target: "_blank",
			rel: "noopener",
		});
	});
});

describe("encodePath", () => {
	test("encodes each segment and keeps slashes", () => {
		expect(
			encodePath("/ba jmc/sem 4/radio production & podcast/a#b?.pdf"),
		).toBe("/ba%20jmc/sem%204/radio%20production%20%26%20podcast/a%23b%3F.pdf");
	});
});

describe("githubRawUrl", () => {
	test("builds an encoded raw.githubusercontent URL", () => {
		expect(
			githubRawUrl(
				"gehuhaldwani/pyqs",
				"main",
				"/bca/sem 1/tcs101_midsem_2023.pdf",
			),
		).toBe(
			"https://raw.githubusercontent.com/gehuhaldwani/pyqs/main/bca/sem%201/tcs101_midsem_2023.pdf",
		);
	});

	test("adds a leading slash when missing", () => {
		expect(githubRawUrl("o/r", "main", "a.pdf")).toBe(
			"https://raw.githubusercontent.com/o/r/main/a.pdf",
		);
	});

	test("does not strip a 'pyqs' folder from the path", () => {
		expect(githubRawUrl("o/r", "main", "/pyqs stuff/a.pdf")).toBe(
			"https://raw.githubusercontent.com/o/r/main/pyqs%20stuff/a.pdf",
		);
	});
});

describe("pdfThumbnailPath", () => {
	test.each([
		["/a/x.pdf", "/a/x.webp"],
		["/a/x.PDF", "/a/x.webp"],
		["/a.pdf dir/x.pdf", "/a.pdf dir/x.webp"],
	])("%s -> %s", (input, expected) => {
		expect(pdfThumbnailPath(input)).toBe(expected);
	});
});

describe("uploaderUrl", () => {
	test("encodes query values so '&' in folder names survives", () => {
		const url = new URL(
			uploaderUrl(
				"/pyqs/ba jmc/sem 4/radio production & podcast/",
				"SEM 4 > RADIO & PODCAST",
			),
		);
		expect(url.origin).toBe("https://uploadpyqs.gehu.in");
		expect(url.searchParams.get("path")).toBe(
			"/pyqs/ba jmc/sem 4/radio production & podcast/",
		);
		expect(url.searchParams.get("title")).toBe("SEM 4 > RADIO & PODCAST");
		expect([...url.searchParams.keys()]).toEqual(["path", "title"]);
	});
});

describe("sitemapIndexUrl", () => {
	test("includes the base path", () => {
		expect(sitemapIndexUrl("https://haldwani.gehu.in", "/pyqs/").href).toBe(
			"https://haldwani.gehu.in/pyqs/sitemap-index.xml",
		);
	});

	test("handles a base without a trailing slash and a root base", () => {
		expect(sitemapIndexUrl(new URL("https://example.com"), "/pyqs").href).toBe(
			"https://example.com/pyqs/sitemap-index.xml",
		);
		expect(sitemapIndexUrl("https://example.com", "/").href).toBe(
			"https://example.com/sitemap-index.xml",
		);
	});
});

test("newIssueUrl fills in the title and body", () => {
	const url = new URL(newIssueUrl("a/b", "Mistake in x & y", "Line 1\nLine 2"));
	expect(url.pathname).toBe("/a/b/issues/new");
	expect(url.searchParams.get("title")).toBe("Mistake in x & y");
	expect(url.searchParams.get("body")).toBe("Line 1\nLine 2");
});
