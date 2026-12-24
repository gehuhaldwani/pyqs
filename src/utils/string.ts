function toTitleCase(str: string): string {
	return str.replace(
		/\w\S*/g,
		(text) => text.charAt(0).toUpperCase() + text.substring(1).toLowerCase(),
	);
}

// The page comes first, since tabs and search results cut off the end.
function formatPageTitle(siteTitle: string, pageTitle?: string): string {
	return pageTitle ? `${pageTitle} | ${siteTitle}` : siteTitle;
}

export { formatPageTitle, toTitleCase };
