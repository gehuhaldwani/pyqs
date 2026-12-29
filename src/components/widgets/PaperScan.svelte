<script lang="ts">
// The paper's PDF in a full-screen dialog, open while the URL ends in #scan.
// The viewer and the PDF are large, so neither is requested until the first time it opens.
import { onMount, type Snippet } from "svelte";
import type { ExamTag } from "@/lib/exam-types";

interface Props {
	src: string;
	path: string;
	title: string;
	exam?: ExamTag;
	// A picture of the first page, shown while the viewer loads.
	children?: Snippet;
}

const { src, path, title, exam, children }: Props = $props();

const HASH = "#scan";

let dialog: HTMLDialogElement;
let viewer = $state<Promise<typeof import("./PdfViewer.svelte")> | null>(null);

// True when the reader opened the scan from this page, so going back in history closes it.
let openedHere = false;

// The viewer has its own zoom, so pinch-zoom is off while it is open.
const LOCKED_VIEWPORT =
	"width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no";

function open() {
	if (dialog.open) return;
	viewer ??= import("./PdfViewer.svelte");
	dialog.showModal();
	const viewport = document.querySelector<HTMLMetaElement>(
		'meta[name="viewport"]',
	);
	if (!viewport) return;
	const unlocked = viewport.content;
	viewport.content = LOCKED_VIEWPORT;
	dialog.addEventListener(
		"close",
		() => {
			viewport.content = unlocked;
		},
		{ once: true },
	);
}

function sync() {
	if (location.hash === HASH) open();
	else dialog.close();
}

// Runs for every way of closing: the viewer's button, Esc, a back gesture and the browser's back button.
function onclose() {
	if (location.hash !== HASH) return;
	if (openedHere) history.back();
	else
		history.replaceState(
			history.state,
			"",
			location.pathname + location.search,
		);
	openedHere = false;
}

onMount(() => {
	sync();
	const onNavigate = () => {
		openedHere = location.hash === HASH;
		sync();
	};
	// Opens on the click itself, since the client router doesn't always report a link within the page.
	const onClick = (event: MouseEvent) => {
		const link = event.target instanceof Element && event.target.closest("a");
		if (!link || link.getAttribute("href") !== HASH) return;
		if (event.button || event.ctrlKey || event.metaKey || event.shiftKey)
			return;
		openedHere = true;
		open();
	};
	document.addEventListener("click", onClick);
	addEventListener("popstate", onNavigate);
	addEventListener("hashchange", onNavigate);
	return () => {
		document.removeEventListener("click", onClick);
		removeEventListener("popstate", onNavigate);
		removeEventListener("hashchange", onNavigate);
	};
});
</script>

{#snippet message(text: string)}
	<div class="absolute inset-x-0 top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-card px-4">
		<p role="status">{text}</p>
		<button type="button" class="link-base min-h-11 px-2 font-semibold text-primary" onclick={() => dialog.close()}>
			Close
		</button>
	</div>
{/snippet}

<!-- Focus starts on the dialog itself, so it isn't lost when the viewer replaces the loading bar. -->
<dialog
	bind:this={dialog}
	autofocus
	{onclose}
	aria-label="Scan of the paper"
	class="m-0 h-dvh max-h-none w-screen max-w-none overscroll-contain border-0 bg-canvas p-0 text-foreground"
>
	{#if viewer}
		{#await viewer}
			{@render message("Opening the scan…")}
			<div class="absolute inset-x-0 top-14 bottom-0 p-3" aria-hidden="true">
				{@render children?.()}
			</div>
		{:then { default: PdfViewer }}
			<PdfViewer {src} {path} {title} {exam} {children} onclose={() => dialog.close()} />
		{:catch}
			{@render message("The viewer didn't load.")}
			<p class="p-4 pt-20">
				Check your connection and
				<button type="button" class="link-base font-semibold text-primary underline" onclick={() => location.reload()}>try again</button>,
				or
				<a href={src} class="link-base font-semibold text-primary underline">open the PDF file</a>.
			</p>
		{/await}
	{/if}
</dialog>
