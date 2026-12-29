# Content

The papers live on the `main` branch of [gehuhaldwani/pyqs](https://github.com/gehuhaldwani/pyqs). Locally, that branch is cloned into the `pyqs/` folder. Every folder becomes a page, and every file the site recognizes becomes a page inside it.

## What the site shows

| File                                   | Shown as                              |
| -------------------------------------- | ------------------------------------- |
| A folder                               | A folder page listing its contents    |
| `index.md` in a folder                 | Text below that folder's listing      |
| A PDF that follows the naming scheme   | A paper, as text or in the PDF viewer |
| Any other `.md` file                   | A doc page with the rendered markdown |
| `README.md`                            | Nothing. It documents the repository. |
| Anything else, including misnamed PDFs | Nothing. The build lists these files. |

Folders with nothing to show are left out. A folder with only an `index.md` or a doc still shows.

## Naming papers

A paper's file name carries its details. The site parses them to build its title, date and sort order.

```text
subject[_SPECIALIZATION]..._type[_number][_back]_year[_month][_date][_setX].pdf
```

| Part           | Format                                        | Example  |
| -------------- | --------------------------------------------- | -------- |
| Subject code   | Lowercase letters, then digits or capitals    | `tcs101` |
| Specialization | Optional, capitals or digits, after a subject | `F1`     |
| Type           | `midsem`, `endsem` or `sessional`             | `endsem` |
| Number         | Optional, one digit                           | `2`      |
| Back paper     | Optional, the word `back`                     | `back`   |
| Year           | Four digits starting with 20                  | `2023`   |
| Month          | Optional, three lowercase letters             | `jun`    |
| Date           | Optional, one or two digits                   | `15`     |
| Set            | Optional, `set` and then capitals or digits   | `setA`   |

Examples:

- `tcs101_midsem_2023.pdf`
- `tcs101_endsem_back_2023_jun_setA.pdf`
- `bba101_F1_midsem_2023_apr.pdf`

A paper can cover more than one subject: `tcs101_tcs102_endsem_2023.pdf`. The contribution guide at `src/pages/contribute.md` explains the same scheme to students, and a test checks that its examples parse.

Folders list papers newest first. For papers from the same date, end sem comes before mid sem, and mid sem before sessional. After that, the number, back paper, subjects and set decide the order.

## Folder names

Page titles in search results come from the folder path, such as `Data Science and NLP Question Papers, MTech Sem 2`. `src/lib/seo.ts` holds the program names and the folder names that sort papers (`mid`, `end`, `old`, `others`, `common`) instead of naming a subject. Words without vowels and one-word names of up to three letters are treated as abbreviations.

A few names get special handling in `ExplorerLayout.astro` and `DirectoryEntry.astro`:

- `MID`, `END`, `OTHERS` and names containing `YEAR ` add the parent folder to the title on the upload prompt, such as `btech > Year 1`.
- `OLD` and names containing `SEM ` add the two parent folders.
- `OTHERS` and `OLD` get a gray folder icon.

## Docs

Any markdown file other than `index.md` and `README.md` becomes a doc. Its page shows the path crumbs and the rendered markdown, without a file list. Docs appear in their folder's listing above the papers.

A doc's name comes from its frontmatter, or from its file name if there is no title:

```md
---

## title: Soft Computing Syllabus

## Units
```

Only plain markdown works. MDX components don't render in docs.

## Skipped files

Each build ends its content step with a summary like this one:

```text
Left out 2 empty directories:
    /bhm/sem 7/food production management 2 a/
    /btech/CSE/sem 6/OTHERS/
Skipped 4 files that did not match the loader rules:
  (no extension) (1)
    /LICENSE
  .md (1)
    /README.md
  .pdf (2)
    /bhm/sem 7/food production management 2 a/BHM701 .pdf
    /btech/CSE/sem 6/OTHERS/tcs 604 (4).pdf
```

The PDFs in this list don't follow the naming scheme. Renaming them puts them, and any folders left out because of them, back on the site.

## Paper text

A paper opens as text when `pyqs/.text/` has a JSON file at the same path as its PDF: `bca/x.pdf` uses `.text/bca/x.json`. Papers without one open in the PDF viewer. `src/lib/paper-text.ts` defines the fields the site reads:

| Field                        | Holds                                                                                   |
| ---------------------------- | --------------------------------------------------------------------------------------- |
| `pdf`                        | The PDF's `path`, page count and `sha256`                                               |
| `paper`                      | Code, subject, course, semester, time and marks                                         |
| `instructions`               | The printed notes, one string each                                                      |
| `sections`                   | Printed sections, with a `label`, a heading and a `body`                                |
| `questions`                  | Questions with `no`, `page`, `marks`, `co`, a `body` and `parts`                        |
| `lead`, on a question        | Directions printed above a group of questions, stored on the first of them              |
| `or`, on a part              | The part is an alternative to the one before it                                         |

A `body` is a list of blocks: `text`, `math`, `list`, `table`, `columns`, `code` or `figure`. Text uses light Markdown, with `$...$` for LaTeX and `<u>` for underlines. A figure names an image in the same folder, such as `x-fig1.webp`.

`pdf.sha256` must match the PDF. If it doesn't, the build prints a warning and leaves the text out, so a changed PDF needs its text checked again.

The text is made outside this repo, and hand corrections are made directly in the JSON files. Don't generate a finished file again.

## Thumbnails

The `thumb.yml` workflow on `main` keeps the `thumbnails` branch in sync with the PDFs. It renders the first page of each new or changed PDF as a WebP image, 512 pixels on its longest side, and deletes thumbnails whose PDF is gone. PDF pages use the thumbnail as their link preview image and show it while the PDF opens.
