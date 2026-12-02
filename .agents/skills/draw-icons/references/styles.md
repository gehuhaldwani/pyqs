# Styles

Use the entries the user named to fill in the traits table in SKILL.md step 2. Each entry says what makes the style recognizable; an icon set in that style needs all of it, or it reads as something else. Names asked for together (a style, a variant, a weight, traits of a second style) combine trait by trait; where two set the same trait differently, ask which wins. A style that isn't listed is described with the same traits, not replaced by the nearest entry.

Numbers are starting points relative to the canvas width (`W`), measured on icons shown at the size each entry names. Smaller icons need relatively heavier lines and wider gaps, larger ones lighter (SKILL.md step 3). Tune them by looking at renders, then keep them fixed for the whole set. "Live area" is how much of the canvas the drawing spans.

## Contents

- Variants most styles come in: weights, duo, fill
- Classic (with sharp and duotone)
- Jelly · Slab · Notdog
- Chisel · Etch
- Vellum · Thumbprint
- Whiteboard · Pixel

## Variants most styles come in

- **Weights.** One drawing, several line thicknesses: thin ≈ 0.025W (a hairline, for large sizes only), light ≈ 0.05W, regular ≈ 0.075W, semibold ≈ 0.1W. A heavier weight leaves less room inside shapes, so it can't simply reuse a lighter weight's coordinates: re-space the details.
- **Duo.** Two tones of one color. The primary carries the outline or the part that identifies the object; the secondary (≈ 0.4 opacity) fills the body. The two layers don't overlap: subtract one from the other.
- **Fill / solid.** The body is one solid shape; details are cut out of it. The silhouette has to read as the object on its own.

## Classic

Even strokes, round caps and joins, rounded corners (≈ 0.1W on large shapes, about half that on small ones), true proportions, no ornament. Live area ≈ 80%; measured at 20px. The neutral default for product UI: its whole character is consistency.

- Build: stroked paths, `fill="none"`, `stroke-linecap="round" stroke-linejoin="round"`. Solid: filled silhouettes with cut-outs at least ≈ 0.08W wide.
- **Sharp:** every corner square, caps butt or square; circles and arcs stay round. Works with every weight and with duotone. Acute miter joins spike past the live area: keep angles at 45° or wider, or bevel the tip by the same amount everywhere.
- **Duotone:** the primary layer is the part that names the object (the roof, the person, the lens) or the outline; the secondary is the body.
- Same everywhere: stroke width, the two corner radii, cap style.

## Jelly

Outlines built from superellipses, and parts that float apart. Where one part would meet another (a roof and its walls, a ring and the head inside it, a page and its folded corner) the line stops short, leaving a gap about one stroke wide, so each part reads as its own piece. Regular weight (≈ 0.083W), round caps. Live area ≈ 83%; measured at 24px.

- Build: squircle corners on every container (`figma-squircle`, smoothing ≈ 0.6–0.8), never a plain radius.
- Duo: the body filled with the secondary tone. Fill: solid squircle shapes; the breaks become gaps between separate pieces.
- Same everywhere: corner smoothing, the width of the breaks.

## Slab

Rounded medium outlines (≈ 0.0625W) where the outer shape's bottom edge is twice as thick as every other line, reading as the depth of a physical button. Inner details keep the plain stroke. Live area ≈ 94%; measured at 32px.

- Build: the outer shape moved straight down by one stroke width, minus the original (`paper` subtract), filled in the primary tone.
- Press: no depth, and the whole drawing moves down by the depth, where the pressed button would sit. Both come in duo (the outer shape's interior in the secondary tone).
- Same everywhere: the depth (one stroke width), always straight down.

## Notdog

Inflated, slightly lumpy solid shapes with large radii and chubby proportions, broken into chunky pieces: eyes, a clapper, calendar rings and globe segments become separate pills (gap ≈ 0.06W). Every piece has a glossy highlight: a thin cut (≈ 0.05W) set the same distance inside the edge. Live area ≈ 94%; measured at 32px.

- The light comes from the top-left: highlights run along the top and left of outer edges, and along the bottom-right inside openings (a lens, a window), over about a third to half of each contour.
- Build: solid silhouette; the highlight is a short stroke offset inward, outlined (`paperjs-offset`) and cut out. Duo: the highlight drawn in the secondary tone instead of cut.
- Same everywhere: light direction, highlight width and inset, how much of the contour it covers.

## Chisel

Heavy carved strokes with 2:1 contrast: sides and bottom edges thick (≈ 0.17W), top edges thin (≈ 0.08W), curves tapering between. Open ends cut at an angle; outer top corners sharp; inner counters and bottom corners small and rounded. The walls are heavy enough that the inside holds only one or two details. Live area ≈ 100%; measured at 24px.

- Build: filled outlines, not strokes. Outline each edge at its width (`paperjs-offset`), union, then cut the open ends with a rotated rectangle.
- Same everywhere: which edges are thick, the thick-to-thin ratio, the end-cut angle.

## Etch

Each icon is one connected solid shape, like a part stamped from sheet metal: sharp outer corners, every detail a thin cut (≈ 0.06W) with rounded ends. Cuts may run in from an edge but never close a loop or cut the shape in two: rings are open C-shapes, a door is a slot from the bottom edge. Live area ≈ 83%; measured at 24px.

- Build: the silhouette, minus outlined cut strokes (`paper` subtract). Cut width is one constant (≥ 1 display pixel).

## Vellum

Flat filled shapes in two overlapping layers, like sheets of translucent paper; where they overlap a third, darkest value appears. No strokes; shapes are simple and mostly sharp-cornered. Live area ≈ 100%; measured at 24px.

- Build: both layers at the light tone (≈ 0.4 opacity); draw the overlap as its own shape (`paper` intersect) at full opacity instead of relying on stacked opacity, and subtract it from both layers so nothing stacks.
- Put the overlap on the part that identifies the object (a door, a lens, a face). The second layer often sticks out past the first. Interior detail is mostly the overlap itself.

## Thumbprint

Two layers printed slightly out of register: a flat fill in the secondary tone (≈ 0.4) and thin primary lines (≈ 0.045W, round caps). Neither is a copy of the other. The fill is the object's main mass; the lines draw the structure the fill leaves out: the roof over a house's walls, the mast and waves of a boat, the top arcs of a cloud whose fill is its lower half. Live area ≈ 83%; measured at 24px.

- The fill is a clean geometric shape: a rounded rectangle, a circle, petals, a folder. Smooth edges, no wobble, no lumps, no holes, corners rounded like the product's (≈ 0.12W on large shapes). Nothing in the style is smudged or uneven.
- The lines are long and structural, 1–3 separate features per icon, enough that the icon names its object at display size. Short ticks and stubs don't count as features.
- The misregistration is per part, not one shift for the whole drawing: lines start on the fill and run past it (the mountain out of a picture frame, the waves under a hull), and a line that follows an edge sits a little off it or overhangs its ends (≈ 0.03–0.06W).
- Build: fill shapes and line paths as separate geometry. The fill is one path at the secondary tone; the lines are one stroked path.
- Check: the fill alone reads as the object's silhouette, and the lines never trace the whole fill outline (that is duotone, not this style).
- Same everywhere: fill opacity and corner radius, line weight, how far lines overhang the fill.

## Whiteboard

Like a dry-erase marker on a board: semibold even strokes (≈ 0.1W), round caps, each line drawn in one quick pass. Live area ≈ 85%; measured at 24px. Without the traits below it reads as a plain rounded outline set with a slight tremor.

- Lines are separate strokes, not one closed outline per shape. A box is two to four strokes; at some corners one stroke runs past the other (≈ 0.05W), at others they meet loosely. Where a line ends against another (a T, a lid on a box), it often runs a little past.
- Shapes are visibly out of true: edges bow, boxes lean, circles are a little egg-shaped, mirrored parts aren't quite equal. This large, slow distortion carries the style at small sizes, where fine wobble is lost.
- Small marks the marker adds: a shine on a lens or a ball, a short tick on a surface. Use them where the object has a surface that takes them, the same marks in the same place on every icon that has one.
- No doubled lines and no breaks in a stroke.
- Build: clean geometry with the overshoots and distortion drawn in, one path per stroke, then `roughjs` (`disableMultiStroke: true`, `preserveVertices: true` so overshoots stay where you drew them, bowing ≈ 1–2, and a fixed seed). Roughjs offsets are in canvas units, not relative: set `roughness` and `maxRandomnessOffset` so the wobble moves a line up to ≈ 0.02W. Output as stroked paths with round caps (roughjs gives a stroke path; set its stroke width yourself).
- Body fill: the outlines aren't closed, so the fillable body is a separate shape (SKILL.md step 4).
- Same everywhere: overshoot length, wobble size, how far shapes lean and bow, seed.

## Pixel

Drawn on a coarse grid of square cells with no curves and no anti-aliasing, like 8-bit game graphics. Lines are one cell thick. The cell count must divide the display size, or cells come out uneven: 10 cells at 20px, 12 at 24px, 16 at 32px (2px cells). Larger icons keep about 12–16 cells and make each cell bigger: the coarseness is the style. Leave one cell free on each side; wide objects may use it. Measured at 24px.

- Build: `shape-rendering="crispEdges"`, the viewBox is the cell count, integer coordinates, horizontal and vertical runs only (`fill` with rects or orthogonal paths, not strokes).
- Curves are stairs. Round a corner by leaving out the corner cell; a circle is a stepped octagon. Every step in one icon uses the same run lengths as the same curve in another.
- Small solid areas (a pupil, a lens) are fine; diagonals are 1-cell steps.
