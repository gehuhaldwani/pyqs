<script lang="ts">
// The header's search button and its dialog. The index loads the first time the dialog opens.
import { Button } from "@/components/starwind-svelte/button";
import { loadSearchItems } from "@/lib/load-search-index";
import { type SearchItem, searchItems } from "@/lib/search";
import { EXAM_TYPE_COLORS, stickyColor } from "@/lib/sticky";
import { addForwardSlashAndBaseUrl } from "@/utils/site-url";

const uid = $props.id();
const listId = `${uid}-results`;
const optionId = (i: number) => `${uid}-option-${i}`;

let dialog: HTMLDialogElement;
let input: HTMLInputElement;

let query = $state("");
let active = $state(0);
let items = $state.raw<SearchItem[]>([]);
let status = $state<"loading" | "ready" | "error">("loading");

const results = $derived(searchItems(items, query));
const typed = $derived(query.trim() !== "");

async function load() {
	if (status === "ready") return;
	status = "loading";
	try {
		items = await loadSearchItems();
		status = "ready";
	} catch {
		status = "error";
	}
}

function open() {
	if (dialog.open) return;
	dialog.showModal();
	input.select();
	load();
}

function isEditable(target: EventTarget | null) {
	return (
		target instanceof HTMLElement &&
		(target.isContentEditable ||
			target.closest("input, textarea, select") !== null)
	);
}

function onShortcut(event: KeyboardEvent) {
	if (event.defaultPrevented || event.altKey) return;
	const commandK =
		(event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
	const slash =
		event.key === "/" &&
		!event.ctrlKey &&
		!event.metaKey &&
		!isEditable(event.target);
	if (!commandK && !slash) return;
	// Another dialog, such as the one for unstarring papers, keeps the keyboard to itself.
	if (document.querySelector('[role="alertdialog"][data-state="open"]')) return;
	event.preventDefault();
	open();
}

function moveTo(i: number) {
	const count = results.items.length;
	if (count === 0) return;
	active = (i + count) % count;
	document
		.getElementById(optionId(active))
		?.scrollIntoView({ block: "nearest" });
}

function onInputKey(event: KeyboardEvent) {
	if (event.isComposing) return;
	if (event.key === "ArrowDown") moveTo(active + 1);
	else if (event.key === "ArrowUp") moveTo(active - 1);
	else if (event.key === "Enter")
		document.getElementById(optionId(active))?.click();
	else return;
	event.preventDefault();
}

// A click that opens a new tab leaves the search open for the next one.
function onPick(event: MouseEvent) {
	if (event.ctrlKey || event.metaKey || event.shiftKey) return;
	dialog.close();
}

// Safari has no closedby, so a click on the backdrop is caught here. There the dialog itself is the target.
function onBackdropClick(event: MouseEvent) {
	if ("closedBy" in HTMLDialogElement.prototype || event.target !== dialog)
		return;
	const box = dialog.getBoundingClientRect();
	const inside =
		event.clientX >= box.left &&
		event.clientX <= box.right &&
		event.clientY >= box.top &&
		event.clientY <= box.bottom;
	if (!inside) dialog.close();
}
</script>

<svelte:window onkeydown={onShortcut} />

{#snippet icon(kind: SearchItem["kind"])}
	<svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		{#if kind === "dir"}
			<path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2" />
		{:else}
			<path d="M14 3v4a1 1 0 0 0 1 1h4" />
			<path d="M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2z" />
			<path d="M9 13h6M9 17h4" />
		{/if}
	</svg>
{/snippet}

{#snippet magnifier(className: string)}
	<svg viewBox="0 0 24 24" class={className} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M21 21l-6 -6" />
	</svg>
{/snippet}

<Button
	variant="outline"
	size="icon"
	class="press border-input bg-transparent shadow-xs lg:w-auto lg:gap-2 lg:px-3.5 dark:bg-transparent"
	aria-haspopup="dialog"
	aria-keyshortcuts="/ Control+K"
	onclick={open}
>
	{@render magnifier("size-5 lg:size-4")}
	<span class="sr-only text-sm lg:not-sr-only">Search</span>
	<kbd class="hidden rounded-md border bg-muted px-1.5 font-mono text-xs text-muted-foreground lg:inline" aria-hidden="true">/</kbd>
</Button>

<dialog
	bind:this={dialog}
	closedby="any"
	aria-label="Search papers and folders"
	class="search-dialog m-0 h-dvh max-h-none w-full max-w-none flex-col overflow-hidden bg-card p-0 text-left text-card-foreground open:flex sm:mx-auto sm:mt-[10vh] sm:h-auto sm:max-h-[min(40rem,80dvh)] sm:max-w-2xl sm:rounded-3xl sm:border sm:shadow-lift"
	onclick={onBackdropClick}
>
	<div class="flex flex-none items-center gap-2 border-b py-2 pr-2 pl-4 has-[input:focus-visible]:border-outline">
		{@render magnifier("size-5 flex-none text-muted-foreground")}
		<!-- svelte-ignore a11y_autofocus -->
		<input
			bind:this={input}
			bind:value={query}
			oninput={() => {
				active = 0;
			}}
			onkeydown={onInputKey}
			type="text"
			role="combobox"
			aria-label="Search papers and folders"
			aria-autocomplete="list"
			aria-expanded={results.items.length > 0}
			aria-controls={listId}
			aria-activedescendant={results.items.length > 0 ? optionId(active) : undefined}
			placeholder="Subject, code or year"
			enterkeyhint="go"
			autocomplete="off"
			autocapitalize="none"
			autocorrect="off"
			spellcheck="false"
			autofocus
			class="h-11 min-w-0 flex-1 border-0 bg-transparent p-0 text-lg outline-none placeholder:text-muted-foreground focus:ring-0"
		/>
		<Button variant="ghost" size="icon" class="press flex-none" aria-label="Close search" onclick={() => dialog.close()}>
			<svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
				<path d="M18 6L6 18M6 6l12 12" />
			</svg>
		</Button>
	</div>

	<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
		{#if status === "error"}
			<div class="flex flex-col items-center gap-4 px-6 py-10 text-center" role="alert">
				<p>The search list didn't load. Check your connection and try again.</p>
				<Button size="md" class="press" onclick={load}>Try again</Button>
			</div>
		{:else if !typed}
			<p class="px-6 py-10 text-center text-muted-foreground">
				Type any words in any order, such as
				<span class="font-semibold whitespace-nowrap text-foreground">cse 4 algo</span> or
				<span class="font-semibold whitespace-nowrap text-foreground">tcs404 endsem 2022</span>.
			</p>
		{:else if status === "loading"}
			<p class="px-6 py-10 text-center text-muted-foreground">Loading the search list…</p>
		{:else if results.items.length === 0}
			<p class="px-6 py-10 text-center text-muted-foreground wrap-break-word">
				Nothing matches “{query.trim()}”. Try fewer words or a subject code.
			</p>
		{/if}

		<!-- Scrolling the list by touch puts the phone's keyboard away, which would cover half of it. -->
		<div id={listId} role="listbox" aria-label="Results" tabindex="-1" ontouchmove={() => input.blur()} class={["p-2", results.items.length === 0 && "hidden"]}>
			{#each results.items as item, i (item.path)}
				<a
					id={optionId(i)}
					role="option"
					aria-selected={i === active}
					tabindex="-1"
					href={addForwardSlashAndBaseUrl(item.path)}
					data-astro-prefetch="false"
					class={["flex items-center gap-3 rounded-2xl p-2.5 outline-offset-[-2px]", i === active && "bg-accent outline-2 outline-outline"]}
					onclick={onPick}
					onpointermove={() => {
						active = i;
					}}
				>
					<span
						class={[
							"grid size-11 shrink-0 place-items-center",
							item.kind === "dir"
								? ["rounded-xl text-sticky-ink", stickyColor(item.title)]
								: ["rounded-md bg-muted", item.kind === "pdf" ? "text-pdf" : "text-doc"],
						]}
					>
						{@render icon(item.kind)}
					</span>
					<span class="flex min-w-0 flex-1 flex-col gap-0.5">
						<span class="flex flex-wrap items-center gap-x-2 gap-y-1">
							<span class={["font-bold wrap-break-word", item.kind === "dir" && "capitalize"]} translate="no">{item.title}</span>
							{#if item.exam}
								<span class={["pill-tag text-sticky-ink", EXAM_TYPE_COLORS[item.exam.type]]}>{item.exam.label}</span>
								<span class="text-sm text-muted-foreground">{item.exam.date}</span>
							{/if}
						</span>
						{#if item.trail.length > 0}
							<span class="text-sm text-muted-foreground capitalize wrap-break-word">{item.trail.join(" › ")}</span>
						{/if}
					</span>
				</a>
			{/each}
		</div>
		{#if results.total > results.items.length}
			<p class="px-6 pt-1 pb-5 text-center text-sm text-muted-foreground">
				Showing the first {results.items.length} of {results.total}. Add another word to narrow it down.
			</p>
		{/if}
	</div>

	<p class="sr-only" role="status">
		{#if typed && status === "ready"}
			{results.total === 0 ? "No results" : `${results.total} result${results.total === 1 ? "" : "s"}`}
		{/if}
	</p>
</dialog>

<style>
	.search-dialog {
		overscroll-behavior: contain;
		opacity: 0;
		transition-property: opacity, translate, display, overlay;
		transition-duration: 150ms;
		transition-timing-function: ease-out;
		transition-behavior: allow-discrete;
	}

	.search-dialog[open] {
		opacity: 1;

		@starting-style {
			opacity: 0;
		}
	}

	/* The backdrop only honors overscroll-behavior when it is a scroll container itself. */
	.search-dialog::backdrop {
		overflow: hidden;
		overscroll-behavior: contain;
		background-color: rgb(0 0 0 / 0.5);
	}

	@media (prefers-reduced-motion: no-preference) {
		.search-dialog {
			translate: 0 -8px;
		}

		.search-dialog[open] {
			translate: 0 0;

			@starting-style {
				translate: 0 -8px;
			}
		}
	}
</style>
