---
version: alpha
name: pyqs-study-board
description: The GEHU PYQs Archive is a study board for the night before an exam. Folders are sticky notes stuck on a dotted board, papers are plain sheets pinned beside them, and the colors come from a student's pencil case. Ballpoint blue for actions and links, highlighter yellow for the one thing that matters on a screen, graphite for text. The job of every screen is to get a student to the right paper in as few taps as possible, mostly on a phone.

colors:
  paper: "#ffffff"
  ink: "#22242a"
  graphite: "#4c4f5a"
  dot: "#d8d9d4"
  rule: "#e3e4e0"
  rule-strong: "#c9cbc5"
  ballpoint: "#2341c2"
  on-ballpoint: "#ffffff"
  highlighter: "#ffe14a"
  marker: "#fff09a"
  surface-muted: "#f6f6f3"
  note-yellow: "#fff3a3"
  note-rose: "#ffd6e6"
  note-blue: "#d3e3ff"
  note-mint: "#d4f5d6"
  note-orange: "#ffe0c0"
  note-lavender: "#e5ddff"
  note-teal: "#c9f1ec"
  note-coral: "#ffd1c9"
  note-ink: "#22242a"
  kind-pdf: "#dc2626"
  kind-doc: "#0284c7"
  board-night: "#18191c"
  sheet-night: "#222328"
  chalk: "#f2f2ee"
  graphite-night: "#b8bbc3"
  ballpoint-night: "#9aaeff"
  marker-night: "#5c4f10"
  footer: "#22242a"

typography:
  display:
    fontFamily: Figtree
    fontSize: 36px
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: -0.02em
  display-lg:
    fontFamily: Figtree
    fontSize: 48px
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: -0.02em
  section:
    fontFamily: Figtree
    fontSize: 24px
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: -0.01em
  section-lg:
    fontFamily: Figtree
    fontSize: 30px
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: -0.01em
  note-title:
    fontFamily: Figtree
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.25
  note-title-lg:
    fontFamily: Figtree
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: Figtree
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-lg:
    fontFamily: Figtree
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: Figtree
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.45
  tag:
    fontFamily: Figtree
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.3
  scribble:
    fontFamily: Excalifont
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.1
  scribble-sm:
    fontFamily: Excalifont
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.2

rounded:
  sheet: 6px
  tag: 8px
  panel: 16px
  note: 24px
  full: 9999px

spacing:
  board-grid: 24px
  gutter: 16px
  gutter-lg: 24px
  section: 48px
  note-padding: 16px
  note-padding-lg: 20px
  header-height: 68px

components:
  board:
    backgroundColor: "{colors.paper}"
    description: Dotted grid of {colors.dot} dots every {spacing.board-grid}. Every page sits on it.
  folder-note:
    backgroundColor: "{colors.note-yellow}"
    textColor: "{colors.note-ink}"
    typography: "{typography.note-title}"
    rounded: "{rounded.note}"
    padding: "{spacing.note-padding}"
    description: A folder. Color and tilt come from a hash of the folder name, so the same folder looks the same on every visit. Icon and title on one row (no icon on phones), with a strip of tape at the top.
  archive-note:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.note}"
    description: OLD and OTHERS folders. Dashed {colors.rule-strong} outline, no tape, no tilt, so current folders stand out.
  paper-sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "{spacing.note-padding}"
    description: A question paper or doc. Square-cornered with a folded top-right corner, never tilted. Shows the subject code, an exam tag and the date.
  exam-tag:
    typography: "{typography.tag}"
    rounded: "{rounded.full}"
    textColor: "{colors.note-ink}"
    description: Sessional {colors.note-yellow}, Mid Sem {colors.note-teal}, End Sem {colors.note-coral}. The same colors in filters and on sheets.
  year-tab:
    backgroundColor: "{colors.highlighter}"
    textColor: "{colors.note-ink}"
    typography: "{typography.scribble}"
    rounded: "{rounded.tag}"
    description: Year heading in a paper list, slightly tilted, followed by a dashed rule.
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    description: Every button is a pill, set once through Starwind's data-slot parts in global.css.
  filter-chip:
    rounded: "{rounded.full}"
    typography: "{typography.small}"
    description: One chip is always pressed. All is ink on paper when pressed; exam chips use their exam color.
  path-crumbs:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.full}"
    description: Sticky under the header. The current folder has the marker stroke behind it.
  empty-slot:
    rounded: "{rounded.note}"
    description: Dashed outline on the board where something will go, such as starred papers or the upload prompt.
  prose-sheet:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.panel}"
    typography: "{typography.body-lg}"
    description: Markdown pages. Max 70 characters a line. Strong text gets the marker stroke; headings stay plain.
  footer:
    backgroundColor: "{colors.footer}"
    textColor: "{colors.chalk}"
    description: The board's dark bottom edge, with the maintainer on a yellow note.
---

# PYQs study board

## Brief

- **Who:** GEHU students, mostly on phones, often the night before an exam, sometimes on a weak connection or offline.
- **Job:** find a past paper for their course, semester and subject, read it, and keep it for revision.
- **What they search by:** program (BCA, BTECH), semester or year, subject name, and the subject code printed on the paper (TCH201).

Every decision below is judged by one question: does it get a student to the right paper faster, or make the paper easier to study?

## Concept

A study board. The dotted board is the desk. Folders are sticky notes because they are where you go next. Papers are plain sheets because they are what you came for. Color comes from the pencil case: ballpoint blue for what you can act on, highlighter yellow for the one thing on a screen that matters most, graphite for everything you read.

The board and notes are the one bold idea. Everything around them stays quiet.

## Colors

The palette is the site's own. It replaces values copied from Miro's brand (`#4262ff`, `#ffd02f`, `#1c1c1e` and Miro's pastels).

- **Paper** `{colors.paper}` and **dots** `{colors.dot}`: the board. Neutral white, not cream.
- **Ink** `{colors.ink}`: body text and the default button. **Graphite** `{colors.graphite}`: secondary text.
- **Ballpoint** `{colors.ballpoint}`: links, focus rings, and the primary action when one action leads a screen.
- **Highlighter** `{colors.highlighter}`: the site mark, year tabs and the reading-progress bar. **Marker** `{colors.marker}`: the stroke behind text that marks "you are here" or "this matters", and text selection.
- **Notes:** eight pastels for folders (`--sticky-*` in `global.css`). Text on a note is always `{colors.note-ink}`, in both themes.
- **Kinds:** `{colors.kind-pdf}` and `{colors.kind-doc}` for file-kind icons only.

Color carries meaning or memory, never decoration:
- Exam types have fixed colors, used the same way in filters and on sheets.
- Folder colors come from a hash of the name, so a student learns "Python is the lavender one".
- Highlighter yellow appears at most once or twice per screen.

**Night:** the board dims to `{colors.board-night}` and sheets to `{colors.sheet-night}`. Notes keep their colors, slightly dimmed, so they stay easy to tell apart. Ink, ballpoint and marker switch to their `-night` values. Text on the board, sheets and muted surfaces meets WCAG AAA (7:1) in both themes. Check a new pair before using it.

## Typography

- **Figtree** for everything you read: headings, note titles, body, tags.
- **Excalifont** for handwriting in the margins: year tabs, the About page title, small annotations such as "advertisement". Never for content a student needs to read quickly.
- **Noto Sans Mono** only inside code blocks.

Scale: display 36 to 48px, section 24 to 30px, note titles 16 to 20px, body 16px (18px in prose), small 14px, tags 12px. Headings are extrabold and balanced (`text-balance`). Prose lines stay under 70 characters.

Rules:
- Sentence case for headings and buttons. Program codes stay as the university writes them (BCA, MCA).
- No accented word inside a headline: no marker stroke, color or italic on one word of an `h1`.
- No all-caps labels and no eyebrow text above headings.
- Counts are numerals in a pill next to the heading ("Papers 12").
- Dates use the paper's own format: "2025 Jun".

## Shape: the kind of thing decides its shape

| Thing | Shape | Radius | Tilt | Shadow |
|---|---|---|---|---|
| Folder | sticky note with tape | `{rounded.note}` | hashed, at most 2° | soft, lifts on hover |
| Archive folder | dashed outline | `{rounded.note}` | none | none |
| Paper or doc | sheet with a folded corner | `{rounded.sheet}` | none | soft, lifts on hover |
| Empty slot | dashed outline | `{rounded.note}` | none | none |
| Prose page | sheet | `{rounded.panel}` | none | soft |
| Button, chip, crumbs, header | pill | `{rounded.full}` | none | soft on floating bars |

This keeps the screen from becoming a grid of identical rounded cards. A student can tell "go deeper" (note) from "open this" (sheet) by shape alone.

## Layout

Content is left-aligned on a `max-w-6xl` column with 16px gutters on phones and 24px from `sm`. The header and path crumbs stick to the top as floating pills.

Home: the course picker is the first thing on screen, even on a 375px phone. The home page has no banner ad; its first ad comes after the grid.

```
┌ (P) PYQs Archive          Focus  ◐  ≡ ┐
└────────────────────────────────────────┘
Pick your program
GEHU previous year papers, by course and semester.
┌──────┐ ┌──────┐
│ BCA  │ │BTECH │   ← notes, 2 columns on phones, 4 on desktop
└──────┘ └──────┘
...
Starred (the list, or a dashed slot explaining how to star)
[ad]
home page notes (markdown)
```

Folder page:

```
(↑) Home / Bca / [Sem 1]        ← sticky crumbs, marker on current
[banner ad]
Pick a folder
[note] [note]
Papers 12
[All] [Mid Sem 4] [End Sem 8]    ← one chip always pressed
2025 ───────────
[sheet] [sheet] [sheet]
Got a paper we're missing? [Upload]
```

Phone density matters most: a note is one row of icon and title. Aim for at least six folders on the first phone screen below the crumbs.

## Motion

- One orchestrated moment: notes settle onto the board, staggered, when the home grid appears. Other pages and lists appear without entrance animation.
- Motion that answers an action is welcome: a note lifts on hover or focus and presses on tap, the star pops, chips press, a dialog scales in, an unstarred card folds away.
- No looping decoration. Doodles stay still.
- Everything respects `prefers-reduced-motion`. Tilts straighten on hover only when motion is allowed.
- Durations 150 to 450ms, ease-out for entering, ease-in-out for feedback.

## Focus and touch

- Every control shows a solid ballpoint outline on keyboard focus. Sheets and notes use the `focus-ring` utility. Starwind controls get theirs from the `data-slot` rule in `global.css`, because their own ring is half transparent.
- Controls are at least 44px tall and wide, even when the icon inside is smaller. Links inside text and footer lists are the exception.

## Components

- **Header:** floating pill with the site mark (a tilted highlighter-yellow "P" tab), title, nav links, search and theme toggle. On phones the nav moves into a menu.
- **Folder note:** icon and title on one row; phones drop the icon so long subject names wrap cleanly. The whole note is the link, so there is no arrow glyph. Tape strip on top.
- **Paper sheet:** subject code as the title, exam tag, date, star button beside it (never inside the link).
- **Paper page:** the viewer fills the screen. "More papers" floats in the bottom-right corner and opens a sheet with the folder path and the newest papers in that folder. A picture of the first page shows until the PDF opens.
- **Year tab:** highlighter-yellow tab in Excalifont, then a dashed rule to the edge.
- **Filter chips:** a single-select group with one chip always pressed. Releasing a chip returns to All. Selection is kept in `?exam=`.
- **Starred list:** sheets in the same shape as paper sheets, with the folder trail in small graphite text. Exam and date use the exam tag, not a dotted string. A star saves the tag as `exam`; stars saved before that keep a `detail` string, which `starredExam()` reads.
- **Empty states:** dashed slot with a doodle, a one-line title and the action that fills it. Starred shows one under the home grid until something is starred.
- **Dialogs:** Starwind alert dialog with pill buttons, title always present.
- **Footer:** dark board edge, maintainer on a yellow note, quick links.

## Writing

Plain, second person, sentence case. Name things by what students call them: program, semester, subject, paper. Buttons say what happens ("Unstar all", "Upload to ..."). Errors say what to do next and don't apologize. Empty states invite the action that fills them. Handwritten scribbles can be lowercase and casual; everything else is direct.

## Do and don't

Do:
- Keep highlighter yellow to one or two places per screen.
- Let shape say what a thing is.
- Keep every page usable at 375px with the content a student came for above the fold.

Don't:
- Add arrows (→) to link or button text.
- Highlight one word inside a headline.
- Join metadata with middle dots ("End Sem • 2025 Jun"); use the tag and the date.
- Loop animations or stagger lists on every page.
- Use Miro's brand colors or any other brand's palette.

## Status

The site follows this spec as of the change that introduced it. Still open:

- Icons come from several libraries. A custom set drawn in the doodle style would finish the look.
