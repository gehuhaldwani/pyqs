import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";

const PREVIEW_SIZE = 128;
const PADDING = 8;
const LABEL_HEIGHT = 16;
const COLUMNS = 8;
const MAX_ICONS = 24;
const ROOT_TAG = /<svg\b[^>]*>/u;
const ROOT_START = /^<svg\b/u;

const THEMES = {
  light: { sheet: "#e5e5e5", tile: "#ffffff", ink: "#000000", label: "#555" },
  dark: { sheet: "#3a3a3a", tile: "#161616", ink: "#f5f5f5", label: "#aaa" },
};

const USAGE =
  "Usage: node sheet.mjs <out.png> <display-px> [--dark] [--fill] <icon.svg>...";

const args = process.argv.slice(2);
const flags = new Set(args.filter((arg) => arg.startsWith("--")));
const [out, displaySize, ...files] = args.filter(
  (arg) => !arg.startsWith("--")
);
const px = Number(displaySize);

if (!(out && px > 0 && files.length)) {
  console.error(USAGE);
  process.exit(1);
}

if (files.length > MAX_ICONS) {
  console.error(
    `${files.length} icons given; a sheet holds at most ${MAX_ICONS}. Split them into sheets of related icons, each with the icons they sit next to.`
  );
  process.exit(1);
}

const theme = flags.has("--dark") ? THEMES.dark : THEMES.light;
const zoom = Math.max(1, Math.floor(PREVIEW_SIZE / px));
const tileWidth = Math.max(PREVIEW_SIZE, px * zoom);
const cellWidth = tileWidth + PADDING * 2;
const cellHeight = PREVIEW_SIZE + px * zoom + LABEL_HEIGHT + PADDING * 4;
const columns = Math.min(COLUMNS, files.length);
const rows = Math.ceil(files.length / COLUMNS);

// Sets attributes on the root <svg> tag, replacing any already there.
const setRootAttributes = (svg, attributes) =>
  svg.replace(ROOT_TAG, (tag) => {
    let result = tag;
    for (const [name, value] of Object.entries(attributes)) {
      const pattern = new RegExp(`\\s${name}="[^"]*"`, "u");
      const attribute = ` ${name}="${value}"`;
      result = pattern.test(result)
        ? result.replace(pattern, attribute)
        : result.replace(ROOT_START, `<svg${attribute}`);
    }
    return result;
  });

const sources = files.map((file) =>
  setRootAttributes(readFileSync(file, "utf8"), {
    color: theme.ink,
    ...(flags.has("--fill") && { fill: "currentColor" }),
  })
);

const render = (svg, width) =>
  new Resvg(svg, {
    fitTo: { mode: "width", value: width },
    background: theme.tile,
  })
    .render()
    .asPng();

const renderPixelated = (svg) =>
  sharp(render(svg, px))
    .resize({ width: px * zoom, kernel: "nearest" })
    .toBuffer();

const escapeXml = (text) =>
  text.replace(
    /[<>&"]/gu,
    (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[char]
  );

const fitLabel = (name) => {
  const maxChars = Math.floor(tileWidth / 6.5);
  return name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name;
};

const position = (i) => ({
  left: (i % COLUMNS) * cellWidth + PADDING,
  top: Math.floor(i / COLUMNS) * cellHeight + PADDING,
});

const tiles = await Promise.all(
  sources.map(async (svg, i) => {
    const { left, top } = position(i);
    return [
      { input: render(svg, PREVIEW_SIZE), left, top },
      {
        input: await renderPixelated(svg),
        left,
        top: top + PREVIEW_SIZE + PADDING,
      },
    ];
  })
);

const sheetWidth = columns * cellWidth;
const sheetHeight = rows * cellHeight;

const labels = files
  .map((file, i) => {
    const { left, top } = position(i);
    const y = top + PREVIEW_SIZE + px * zoom + PADDING * 2 + LABEL_HEIGHT - 4;
    const name = escapeXml(fitLabel(basename(file, ".svg")));
    return `<text x="${left}" y="${y}">${name}</text>`;
  })
  .join("");

const labelLayer = new Resvg(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${sheetWidth}" height="${sheetHeight}" font-family="Helvetica, Arial, sans-serif" font-size="11" fill="${theme.label}">${labels}</svg>`
)
  .render()
  .asPng();

await sharp({
  create: {
    width: sheetWidth,
    height: sheetHeight,
    channels: 3,
    background: theme.sheet,
  },
})
  .composite([...tiles.flat(), { input: labelLayer, left: 0, top: 0 }])
  .toFile(out);
