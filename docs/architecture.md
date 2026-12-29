# Architecture

The site follows one idea: everything is a file. A content loader walks the papers folder, and every folder and file it keeps becomes a page. Folders list their contents, and files open in a viewer that depends on their kind.

## Build pipeline

```mermaid
flowchart LR
    A[pyqs/ folder] --> B[fs loader]
    B -->|rules keep, skip or enrich| C[(content store)]
    C --> D["[...slug].astro"]
    D --> E[folder pages]
    D --> F[file pages]
```

1. `src/content.config.ts` defines one content collection, `fs`, backed by the `filesystemLoader` from `src/lib/content/loader.ts`.
2. The loader walks `pyqs/` and asks the rules in `src/lib/content/pyq-rules.ts` about each file. A rule returns the entry to store, possibly with extra data, or `null` to skip the file.
3. The loader validates every entry against the zod schema in `src/lib/content/schema.ts` and stores it with a digest of its data.
4. `src/pages/[...slug].astro` creates one page per stored entry.

## Content entries

Every entry has a `type` of `dir` or `file`, and a `path` that is also its URL, such as `/bca/sem 1/`.

| Field                  | On     | Meaning                                                                        |
| ---------------------- | ------ | ------------------------------------------------------------------------------ |
| `directories`, `files` | `dir`  | The folder's children. Child folders are summaries without their own contents. |
| `kind`                 | `file` | How the file is listed and shown: `pdf`, `doc`, or `file` as the fallback      |
| `pyq`                  | `file` | Details parsed from a paper's file name, such as subjects, exam type and year  |
| `title`                | `file` | A display name, taken from a markdown file's frontmatter                       |
| `related`              | `file` | Up to eight other papers in the folder, on the file's own page only            |
| `text`                 | `file` | The paper as text, on the file's own page only                                 |

`related` comes from the `related` rule. It is part of the digest, so adding a paper also rebuilds the pages of the papers beside it.

`text` comes from the `text` rule, which reads `pyqs/.text/`. That folder mirrors the archive: the text of `bca/x.pdf` is `.text/bca/x.json`, with its figures beside it as `x-fig1.webp`. Each JSON file records the SHA-256 of the PDF it was read from. If the PDF has changed since, the loader prints a warning and leaves the text out. Papers without text open in the PDF viewer.

The loader also:

- skips hidden files and folders, whose names start with a dot;
- renders a folder's `index.md` below its listing;
- leaves out folders with nothing kept inside them, except the root;
- deletes stale entries from the cached content store when files disappear;
- prints a summary of skipped files, grouped by extension, and of folders it left out.

## Pages

```mermaid
flowchart TD
    S["[...slug].astro"] -->|type dir| X[ExplorerLayout]
    S -->|type file| F[FileLayout]
    F -->|kind pdf| P[PdfLayout]
    F -->|kind pdf with text| T[PaperLayout]
    F -->|kind doc| D[DocLayout]
    F -->|kind file| L[download page]
    X --> B[BrowseLayout]
    D --> B
    T --> B
```

`src/lib/seo.ts` builds each page's title, description and breadcrumbs from its entry. `Head.astro` prints them with a canonical link and `BreadcrumbList` data. The 404 and offline pages set `noindex`.

`BrowseLayout` is the shared frame for folder, doc and paper text pages. It shows the path crumbs and the page content, with an ad slot above them unless `ads` or `banner` is off. `ExplorerLayout` adds the entry list and the folder's `index.md`. `DocLayout` adds the rendered markdown.

`PdfLayout` uses `BaseLayout` without the header and footer. It embeds the [EmbedPDF](https://www.embedpdf.com/) viewer, which loads the PDF from `raw.githubusercontent.com`, and floats `PaperPanel` in the bottom-right corner. The panel links to the folders above and to the `related` papers, and its links are in the HTML even while it is closed. The paper's thumbnail covers the canvas until the PDF opens.

A PDF with `text` gets `PaperLayout` instead, where the text is the page. Nothing of the viewer or the PDF loads with it. "View scan" links to `#scan`, and `PaperScan.svelte` then opens a `<dialog>`, imports `PdfViewer.svelte` and loads the PDF. The hash makes the back button close the scan and gives it a link of its own. Each question has a link too, such as `#q3`. These pages show no ads.

`PaperText` and `PaperTextBlocks` render the text on the server:

- `src/lib/paper-text-html.ts` turns the light markup into HTML, with equations as MathML from [Temml](https://temml.org).
- `CodeBlock` colors code with Shiki when `src/lib/code-languages.ts` knows its language. The colors are the `--astro-code-*` variables in `global.css`, so they follow the theme.
- `table` blocks were printed with rules or headings and use the Starwind table. `columns` blocks were printed side by side, as in a match-the-columns question.
- Figures load from `raw.githubusercontent.com`.

"Copy for AI" copies the paper as Markdown with LaTeX equations (`toMarkdown` in `src/lib/paper-text.ts`).

`PdfViewer.svelte` maps the viewer's theme colors to the site's CSS variables and uses the site font. The theme option only covers colors, so a small stylesheet adopted into the viewer's open shadow root adds the dotted canvas and pill buttons. Annotations and panels are on, and panels are needed for the annotation style panel.

The reader's annotations are saved in the browser's IndexedDB (`src/lib/annotation-store.ts`), keyed by the PDF's URL, and imported again when the paper opens. Only annotations the reader made are saved, not ones inside the PDF, so nothing doubles up. Saves run shortly after each change and right away on leaving the page. They stay on that browser and device only. Export still downloads a PDF copy with them.

## Adding a file kind

File kinds keep the site open to new formats. To add one:

1. Add the kind to `FILE_KINDS` in `src/lib/content/schema.ts`.
2. Add a rule for its extension in `src/lib/content/pyq-rules.ts` that returns the entry with that `kind`.
3. Add a list item component in `src/components/widgets/explorer/` and render it in `EntryList.astro`.
4. Add a layout and a branch for the kind in `src/layouts/FileLayout.astro`.
5. Add tests for the rule in `tests/pyq-rules.test.ts`.

Office files are meant to be converted to PDF in the content repository's CI, so they reuse the PDF viewer instead of adding a kind.

## URLs

The site is served under the `/pyqs/` base path with trailing slashes. Two modules build URLs:

- `src/utils/url.ts` holds pure helpers such as `joinBase`, `githubRawUrl` and `uploaderUrl`. It has no `astro:*` imports, so the tests can import it.
- `src/utils/site-url.ts` binds those helpers to the Astro config. Use `addForwardSlashAndBaseUrl` for page links and `addBaseUrl` for assets.

Use the `NavLink` component for links. It adds the base path to site paths, and `target="_blank" rel="noopener"` to external links.

## Client-side behavior

The site uses Astro's `ClientRouter`, so page changes happen without full reloads.

- **Prefetching.** Links prefetch on hover by default. Folder and doc links prefetch when they scroll into view, because their pages are light. Chrome prerenders prefetched pages because of the `clientPrerender` flag.
- **Svelte islands.** Interactive widgets are Svelte 5 components hydrated as Astro islands: `ReadingProgress`, `ExamFilter`, `StarButton`, `StarredFiles`, `SavedPapers`, `PdfViewer`, `PaperScan`, `SiteSearch`, and the footer's `FooterBuildTime` and `FooterSocials`. Islands that wrap Astro-only markup, such as icons, take it as children. Scripts that must run before paint or once per visit stay in `Head.astro`.
- **Footer refresh.** Incremental builds can reuse a page's HTML from an older build. The `FooterBuildTime` and `FooterSocials` islands fetch `/build-info.json` once per visit (`src/lib/load-build-info.ts`), which every build regenerates, and show its build time and social links.
- **Search.** `SiteSearch` in the header opens with its button, `/` or `Ctrl+K`, and finds folders and files. Every typed word has to appear in an item's path or title, in any order. `src/pages/search-index.json.ts` writes the list on every build with `createSearchIndex`, and `src/lib/load-search-index.ts` fetches it once per visit, when the search first opens. Matching and ranking are in `src/lib/search.ts`. The index order breaks ties: shallow folders first, then the newest papers. PDF viewer pages have no header, so they have no search.
- **Ads.** An inline loader in `Head.astro` loads AdSense once per visit, on the first page whose `<meta name="ads">` is `on`. It fills each slot shortly before it scrolls into view, filling earlier slots first because AdSense fills them in page order. PDF and paper text pages set the meta to `off`. Slots come from `EntryListContentBlock.astro`: a short banner above the content, an in-feed slot in lists of six or more, and one at the end of papers and docs. Slots AdSense leaves unfilled are hidden.
- **Path crumbs.** `BrowseLayout` pins the crumbs right under the fixed-height header (`--header-h`), with nothing above them. They sit at the same spot on every page, so their view transition only morphs the width instead of sliding from the old page's scroll position.
- **Theme.** Starwind's theme script applies the stored or system theme before the page paints.

## Installable app and offline use

The site is a PWA. `src/pages/manifest.webmanifest.ts` builds the manifest from `createManifest` in `src/lib/pwa.ts`, scoped to the `/pyqs/` base. The icons in `public/icons/` come from `scripts/icons/icon.html`; run `bun run icons` after changing it.

`Head.astro` registers the service worker in production builds only. `src/pages/sw.js.ts` serves `src/lib/service-worker.js` with `VERSION`, `BASE` and `PAPERS_ORIGIN` defined in front of it. That route has no `cacheKey`, so each build gets a new version and browsers pick up the new worker on their next visit.

| Request                                            | Strategy                                                                      | Cache         |
| -------------------------------------------------- | ----------------------------------------------------------------------------- | ------------- |
| `/_astro/` files, EmbedPDF files on jsDelivr       | Cache first. The file names change when the content does.                     | `pyqs-assets` |
| Pages, including the client router's fetches       | Network first. A saved copy answers after 4 seconds, or at once when offline. | `pyqs-pages`  |
| `search-index.json`                                | Network first, like pages, so search works offline after its first use.       | `pyqs-data`   |
| Papers on `raw.githubusercontent.com`              | Cache first, so an opened paper works offline.                                | `pyqs-papers` |
| Everything else, such as ads and `build-info.json` | Not handled                                                                   | none          |

Each cache drops its oldest entries past a limit (papers keep 60). Lookups ignore `Vary`, because cached responses vary on headers such as `Origin` that differ between requests. An unsaved page offline gets `/offline/`, which lists the papers saved in `pyqs-papers` and is left out of the sitemap.

## Styling

Tailwind CSS 4 and [Starwind UI](https://starwind.dev) components. The Starwind CLI generates `src/components/starwind/` (Astro), `src/components/starwind-svelte/` (Svelte, beta), `src/styles/starwind.css` and `src/lib/utils/starwind/`, so edit them through the CLI.

Motion stays small and skips users who ask for reduced motion. Cards fade up with `animate-rise` (set `--i` for a staggered list, which also replays when the exam filter shows a card again), cards and buttons press down slightly with `active:scale-*`, and islands use Svelte transitions or the Web Animations API for state changes, such as the star pop.

Toggles in islands (stars, exam chips, Unstar all) tick on tap through the `haptic` attachment in `src/lib/haptics.ts`. Astro elements, such as the theme toggle, opt in with a `data-haptic` attribute, which a script in `Header.astro` picks up after each page load. On iOS it uses `ios-haptics`, which lays an invisible label over the control that forwards the tap to a hidden native switch, and on Android it calls `navigator.vibrate`. The iOS tick needs a real tap, so it can't be fired from code, and it doesn't suit links, since a label inside an `<a>` is invalid.

`src/styles/global.css` holds the site's own color tokens (`pdf`, `doc`, `support`, `brand-yellow`) and utilities for class combinations used in several places, such as `link-base`, `press` and `empty-slot`.

The look follows [DESIGN.md](../DESIGN.md): a dotted whiteboard canvas (`bg-canvas`), pastel sticky notes (`sticky-note` with a `bg-sticky-*` color), white `paper-card`s and black pill buttons. `global.css` overrides Starwind's tokens instead of editing `starwind.css`. `src/lib/sticky.ts` picks a note color from a folder's name, so a folder keeps its color on every page. Illustrations are inline SVGs in `src/components/ui/Doodle.astro`.

The default share image, `public/og.png`, comes from `scripts/og-image/banner.html`. After changing the banner, run `bun run og`, which screenshots it with a local Edge or Chrome (or `BROWSER_PATH`) and compresses the PNG. PDF pages use their own thumbnail instead.

Study helpers aimed at short attention spans:

- Folder pages group papers by year and offer exam-type filter chips.
- Doc, post and paper text pages show a `ReadingProgress` bar.
- Papers can be starred from their card in a folder (`StarButton`) from the paper's text page or from the PDF viewer's toolbar. The home page lists them where the hero used to be (`StarredFiles`), with an empty card when there are none. Stars live in `localStorage` under `pyqs-starred`, so they stay on one device. `src/lib/starred.ts` holds the pure list logic and `src/lib/starred.svelte.ts` the store every island shares, synced across tabs.
