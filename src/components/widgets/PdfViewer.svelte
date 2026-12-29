<script lang="ts">
import { navigate } from "astro:transitions/client";
import type {
	CommandDefinition,
	LayoutFunction,
	ThemeConfig,
	Viewer,
} from "@embedpdf/viewer-svelte";
import { PDFViewer } from "@embedpdf/viewer-svelte";
import { onMount, type Snippet } from "svelte";
import { prefersReducedMotion } from "svelte/motion";
import { fade } from "svelte/transition";
import type { ExamTag } from "@/lib/exam-types";
import { type AnnotationApi, keepAnnotations } from "@/lib/pdf-annotations";
import { starred } from "@/lib/starred.svelte";

interface Props {
	src: string;
	// What the star saves: the page's site path and the text its card shows on the home page.
	path: string;
	title: string;
	exam?: ExamTag;
	// A picture of the first page, shown until the paper opens.
	children?: Snippet;
	// Runs instead of going up a folder when the viewer is closed.
	onclose?: () => void;
}

const { src, path, title, exam, children, onclose }: Props = $props();

const CLOSE_COMMAND_ID = "site:close";
const STAR_COMMAND_ID = "site:star";

type AppState = { starred: boolean; toggleStar: () => void };

// The picture also goes after a while on its own, so it can't cover the viewer's message when a paper fails to open.
const PREVIEW_MS = 12_000;
let opening = $state(true);
let element = $state<HTMLElement | null>(null);
let viewerReady = $state(false);

// The server renders the paper unstarred, so the star shows once the island mounts.
let mounted = $state(false);
const appState: AppState = $derived({
	starred: mounted && starred.has(path),
	toggleStar: () => starred.toggle({ path, title, exam }),
});

// Tabler's star. The fill only draws while the accent is set, so the outline is its own path and always shows.
const STAR_PATH =
	"M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z";
const icons = {
	star: [{ d: STAR_PATH, fill: "secondary" as const }, STAR_PATH],
};

const features = {
	forms: false,
	redaction: false,
	snapshots: false,
	signatures: false,
	stamps: false,
	comments: false,
	shapes: false,
	"documents.open": false,
};

const commands: CommandDefinition<AppState>[] = [
	{
		id: STAR_COMMAND_ID,
		// No `active`, since the viewer draws pressed buttons with a ring. The fill and label show the state.
		label: "{action}",
		labelParams: ({ appState }) => ({
			action: appState.starred ? "Unstar" : "Star",
		}),
		icon: "star",
		iconAccent: ({ appState }) =>
			appState.starred ? { secondary: "var(--brand-yellow)" } : null,
		run: ({ appState }) => {
			appState.toggleStar();
		},
	},
	{
		id: CLOSE_COMMAND_ID,
		label: "Close",
		icon: "x",
		run: () => {
			if (onclose) onclose();
			else void navigate("../");
		},
	},
];

// Download and the view controls sit at the end with search, and Close comes last.
// Scanned papers rarely have text to search, and 320px phones need the room for the close button.
const layout: LayoutFunction = (layout, env) => {
	let next = layout
		.removeBar(["form", "redact", "insert"])
		.remove(["menu:document", "menu:view"], { from: "main" })
		.add("document:download", { to: "main", section: "end", group: "paper" })
		.add("menu:view", { to: "main", group: "paper" })
		.add(
			{ command: STAR_COMMAND_ID, importance: 4 },
			{ to: "main", section: "end" },
		)
		// Importance 5 pins it, so it never moves into the "More" menu on narrow screens.
		.add(
			{ command: CLOSE_COMMAND_ID, importance: 5 },
			{ to: "main", section: "end" },
		);
	if (env.width <= 400) next = next.remove("panel:search", { from: "main" });
	return next;
};

// Site variables reach the viewer because custom properties inherit into shadow DOM.
// The background is transparent so the element's own bg-canvas dots show behind the pages.
const tokens = {
	accent: "var(--foreground)",
	background: "transparent",
	surface: "var(--card)",
	"surface-raised": "var(--popover)",
	text: "var(--foreground)",
	"text-muted": "var(--muted-foreground)",
	border: "var(--border)",
	hover: "var(--accent)",
	canvas: "var(--background)",
	tooltip: "var(--foreground)",
	"tooltip-text": "var(--background)",
	font: "var(--font-figtree), system-ui, sans-serif",
};

// The viewer follows the site toggle, which sets the .dark class, rather than the OS.
let dark = $state(false);
const theme: ThemeConfig = $derived({
	preference: dark ? "dark" : "light",
	tokens,
});

onMount(() => {
	mounted = true;
	const root = document.documentElement;
	const sync = () => {
		dark = root.classList.contains("dark");
	};
	sync();
	const observer = new MutationObserver(sync);
	observer.observe(root, { attributes: true, attributeFilter: ["class"] });
	const previewTimeout = setTimeout(() => {
		opening = false;
	}, PREVIEW_MS);
	return () => {
		observer.disconnect();
		clearTimeout(previewTimeout);
	};
});

// On narrow screens the viewer hides some modes behind an arrow button that has no name for screen readers.
// It adds and removes that button as the toolbar resizes, so the name is set again on each change.
$effect(() => {
	const root = element?.shadowRoot;
	if (!viewerReady || !root) return;
	const nameModeMenu = () => {
		root
			.querySelector('[part~="mode-tab"][aria-haspopup]:not([aria-label])')
			?.setAttribute("aria-label", "More modes");
	};
	nameModeMenu();
	const observer = new MutationObserver(nameModeMenu);
	observer.observe(root, { childList: true, subtree: true });
	return () => observer.disconnect();
});

function onready(viewer: Viewer) {
	viewerReady = true;
	// The annotation plugin belongs to the document, so it appears once the PDF has opened.
	// Saving starts when its status is ready, which is after every annotation in the PDF has loaded.
	let attached = false;
	viewer.watch(
		() => viewer.tryGet("annotation")?.getStatus(),
		(status) => {
			const api = viewer.tryGet("annotation");
			if (status !== "ready" || !api || attached) return;
			attached = true;
			opening = false;
			keepAnnotations(api as unknown as AnnotationApi, src);
		},
		{ immediate: true },
	);
}
</script>

<div class="relative">
<PDFViewer
    bind:element
    {src}
    {features}
    {commands}
    {layout}
    {theme}
    {icons}
    {appState}
    {onready}
    warnBeforeLeaving={false}
    class="bg-canvas w-full h-dvh pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)]"
/>
{#if opening && children}
	<!-- Starts below the viewer's 56px toolbar and lets taps through to the viewer. -->
	<div
		class="pointer-events-none absolute inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] bottom-0 p-3"
		aria-hidden="true"
		out:fade={{ duration: prefersReducedMotion.current ? 0 : 200 }}
	>
		{@render children()}
	</div>
{/if}
</div>
