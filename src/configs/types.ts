interface NavigationEntry {
	type: "internal" | "external";
	name: string;
	url: string;
}

interface SiteConfig {
	site: {
		title: string;
		// Ends every page's <title>. Shorter than the site title, since search results cut long ones.
		titleSuffix: string;
		homeTitle: string;
		description: string;
		url: string;
		githubRepo: string;
		contentBranch: string;
		thumbnailsBranch: string;
		ogImage: string;
		favicon: string;
		timezone: string;
	};
	header: {
		links: NavigationEntry[];
	};
	footer: {
		maintainer: {
			name: string;
			designation: string;
			support: string;
		};
		links: NavigationEntry[];
	};
}

type Social = {
	id: string;
	name: string;
	url: string;
	iconify: string;
};

export type { NavigationEntry, SiteConfig, Social };
