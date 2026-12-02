<script lang="ts">
// Filter chips for the paper list. The list stays server-rendered, so the island only hides papers by their data-exam.
import { onMount } from "svelte";
import type { Attachment } from "svelte/attachments";
import {
	ToggleGroup,
	ToggleGroupItem,
} from "@/components/starwind-svelte/toggle-group";
import { haptic } from "@/lib/haptics";

interface Chip {
	type: string;
	label: string;
	count: number;
	// A background utility such as bg-sticky-yellow.
	color: string;
}

interface Props {
	chips: Chip[];
}

const { chips }: Props = $props();

// One chip is always pressed. Releasing a chip goes back to All.
let value = $state<string[]>(["all"]);
const selected = $derived(value[0] ?? "all");

// The filter lives in ?exam= so a filtered list can be shared or reloaded.
// It is read after mount, since the server renders every folder unfiltered.
const PARAM = "exam";
onMount(() => {
	const exam = new URLSearchParams(location.search).get(PARAM);
	if (exam && chips.some((chip) => chip.type === exam)) value = [exam];
});

function onValueChange(next: string[]) {
	// The group writes the empty value after this runs, so All is pressed again on the next tick.
	if (next.length === 0) queueMicrotask(() => (value = ["all"]));
	const url = new URL(location.href);
	if (next[0] && next[0] !== "all") url.searchParams.set(PARAM, next[0]);
	else url.searchParams.delete(PARAM);
	// Keeps history.state, which the Astro router stores its own data in.
	history.replaceState(history.state, "", url);
}

const filterList: Attachment<HTMLElement> = (node) => {
	const list = node.closest("[data-paper-list]");
	if (!list) return;
	for (const paper of list.querySelectorAll<HTMLElement>("[data-exam]")) {
		paper.hidden = selected !== "all" && paper.dataset.exam !== selected;
	}
	for (const group of list.querySelectorAll<HTMLElement>("[data-year-group]")) {
		group.hidden = !group.querySelector("[data-exam]:not([hidden])");
	}
};

// The chip rule in global.css reads its colors from variables.
// The theme is inline, so bg-sticky-yellow has no --color-* variable and this reads --sticky-yellow instead.
function chipColor(color: string) {
	return `var(--${color.replace(/^bg-/, "")})`;
}
</script>

<div class="mb-8" {@attach filterList}>
	<ToggleGroup
		bind:value
		{onValueChange}
		size="sm" class="flex-wrap" aria-label="Filter papers by exam">
		<ToggleGroupItem
			value="all"
			data-chip
			class="motion-safe:active:scale-95"
			style="--chip-bg: var(--card); --chip-fg: var(--foreground); --chip-border: var(--border); --chip-on-bg: var(--foreground); --chip-on-fg: var(--background)"
			{@attach haptic}
		>
			All
		</ToggleGroupItem>
		{#each chips as chip (chip.type)}
			<ToggleGroupItem
				value={chip.type}
				data-chip
				class="motion-safe:active:scale-95"
				style="--chip-bg: {chipColor(chip.color)}; --chip-fg: var(--sticky-ink)"
				{@attach haptic}
			>
				{chip.label}
				<span class="opacity-60">{chip.count}</span>
			</ToggleGroupItem>
		{/each}
	</ToggleGroup>
</div>
