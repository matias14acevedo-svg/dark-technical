// Custom palettes, image nodes and presentations without animation.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import { cleanTheme, contrast, extractPalette, harmonize, isNeutral, presetOf, themeKeys, themePresets, themeVariables } from "../src/svg/theme.js";
import { palette } from "../src/svg/components.js";
import { validateSpec } from "../src/generator/validate.js";
import { renderDiagram } from "../src/generator/render.js";
import { interactiveData, renderInteractive } from "../src/generator/interactive.js";
import { renderHtml } from "../src/generator/render.js";
import { pageColors } from "../src/svg/theme.js";
import { pageSpec, setPageSpec } from "../src/generator/pages.js";
import { dictionaryKeys } from "../editor/i18n.js";
import * as M from "../src/editor/model.js";

const read = (file) => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const spec = (extra = {}) => ({
  title: "Palette",
  nodes: [{ id: "a", label: "A", x: 40, y: 40 }, { id: "b", label: "B", accent: true, x: 320, y: 40 }],
  edges: [{ from: "a", to: "b" }, { from: "b", to: "a", accent: true }],
  ...extra,
});

/** RGBA bytes: `parts` is [[r, g, b, a], count] in order. */
function pixels(parts) {
  const out = [];
  for (const [[r, g, b, a = 255], count] of parts) for (let index = 0; index < count; index += 1) out.push(r, g, b, a);
  return Uint8ClampedArray.from(out);
}

test("the main colours of an image come out most common first", () => {
  const data = pixels([
    [[255, 255, 255], 600],
    [[41, 69, 148], 280],
    [[45, 72, 150], 20], // anti-aliased edge of the blue
    [[247, 194, 38], 100],
    [[0, 0, 0, 0], 400], // transparent: skipped
  ]);
  const colours = extractPalette(data);
  assert.deepEqual(colours.map((colour) => colour.hex), ["#FFFFFF", "#294594", "#F7C226"]);
  assert.equal(colours[0].share, 0.6);
  assert.ok(isNeutral("#FFFFFF") && !isNeutral("#294594"));
  assert.deepEqual(extractPalette(new Uint8ClampedArray()), []);
  assert.deepEqual(extractPalette(pixels([[[1, 2, 3, 0], 10]])), []);
});

test("a harmonic palette keeps accents readable on its background", () => {
  for (const mode of ["dark", "light"]) {
    const theme = harmonize(["#FFFFFF", "#294594", "#F7C226"], { mode });
    assert.equal(theme.mode, mode);
    for (const key of themeKeys) assert.match(theme[key], /^#[0-9A-F]{6}$/, `${mode} ${key}`);
    assert.ok(contrast(theme.accent, theme.canvas) >= 4.5, `${mode} accent`);
    assert.ok(contrast(theme.accentSecondary, theme.canvas) >= 3, `${mode} second accent`);
    assert.ok(contrast(theme.text, theme.canvas) >= 12, `${mode} text`);
    assert.ok(contrast(theme.text, theme.surface) >= 12, `${mode} text on surfaces`);
  }
  const dark = harmonize(["#FFFFFF", "#294594", "#F7C226"]);
  assert.ok(contrast(dark.canvas, "#000000") < 1.3, "a dark palette has a dark background");
  const chosen = harmonize(["#294594", "#F7C226"], { accent: "#F7C226", secondary: "#294594", mode: "dark" });
  assert.equal(chosen.accent, "#F7C226", "a chosen accent that already reads is kept");
  assert.ok(harmonize([]).accent, "no colours still gives a palette");
  assert.equal(cleanTheme({ accent: "#abcdef", nope: "#000000", line: "red" }).accent, "#ABCDEF");
  assert.equal(cleanTheme({ line: "red" }), null);
  assert.equal(themeVariables({ accent: "#ABCDEF", accentSecondary: "#123456" }), "--dt-accent:#ABCDEF;--dt-accent-secondary:#123456");
});

test("ready-made palettes keep their colours exact and stay legible", () => {
  const preset = themePresets.find((item) => item.id === "blue-gold");
  assert.deepEqual(preset.colors, ["#0A327A", "#EAB424"]);
  assert.equal(preset.dark.surface, "#0A327A");
  assert.equal(preset.dark.accent, "#EAB424");
  assert.equal(preset.light.accent, "#0A327A");
  assert.equal(preset.light.accentSecondary, "#EAB424");
  for (const item of themePresets) {
    for (const mode of ["dark", "light"]) {
      const theme = item[mode];
      assert.equal(theme.mode, mode);
      for (const key of themeKeys) assert.match(theme[key], /^#[0-9A-F]{6}$/, `${item.id} ${mode} ${key}`);
      assert.deepEqual(validateSpec(spec({ theme })).errors, []);
      assert.ok(contrast(theme.text, theme.canvas) >= 7 && contrast(theme.text, theme.surface) >= 7, `${item.id} ${mode} text`);
      assert.ok(contrast(theme.accent, theme.canvas) >= 4.5, `${item.id} ${mode} accent`);
      assert.ok(contrast(theme.line, theme.canvas) >= 3, `${item.id} ${mode} lines`);
      assert.deepEqual(presetOf(theme), { preset: item, mode });
    }
  }
  assert.equal(presetOf({ ...preset.light, accent: "#123456" }), null, "a changed colour is no longer the preset");
  assert.equal(presetOf(null), null);
});

test("a theme recolours this diagram only, arrowheads included", () => {
  const theme = harmonize(["#294594", "#F7C226"], { mode: "light" });
  const plain = renderDiagram(spec());
  assert.doesNotMatch(plain, /data-dt-palette/);
  const svg = renderDiagram(spec({ theme }));
  const id = svg.match(/data-dt-palette="([^"]+)"/)[1];
  assert.ok(svg.includes(`svg[data-dt-palette="${id}"]{--dt-canvas:${theme.canvas};`), "the rule is keyed to this drawing");
  const markers = svg.match(/<marker[\s\S]*?<\/marker>/g).join("");
  assert.ok(markers.includes(theme.lineStrong) && markers.includes(theme.accent));
  assert.doesNotMatch(markers, /#C7CCCE|#B9F21D/);

  // Outside the default variables, no colour of the default palette is left.
  const example = JSON.parse(read("examples/content-kit.json"));
  const body = renderDiagram({ ...example, theme }).replace(/<style>[\s\S]*?<\/style>/, "");
  for (const item of palette) assert.ok(!body.includes(item.hex), `${item.id} ${item.hex}`);
});

test("the theme is validated and shared by every sheet", () => {
  assert.deepEqual(validateSpec(spec({ theme: harmonize(["#294594"]) })).errors, []);
  const errors = validateSpec(spec({ theme: { accent: "blue", glow: "#FFFFFF", mode: "dim" } })).errors;
  assert.ok(errors.includes("theme.accent: must be a #RRGGBB colour"), errors.join("\n"));
  assert.ok(errors.some((error) => error.startsWith("theme.glow: unknown colour")));
  assert.ok(errors.includes("theme.mode: must be one of dark, light"));
  assert.deepEqual(validateSpec(spec({ theme: "light" })).errors, ["theme: must be an object"]);

  const doc = { title: "Deck", theme: { accent: "#294594" }, pages: [{ nodes: [{ id: "a", label: "A" }] }, { nodes: [{ id: "b", label: "B" }] }] };
  assert.equal(pageSpec(doc, 1).theme.accent, "#294594");
  const next = setPageSpec(doc, 1, { ...pageSpec(doc, 1), theme: { accent: "#F7C226" } });
  assert.equal(next.theme.accent, "#F7C226");
  assert.equal(next.pages[1].theme, undefined);
  assert.deepEqual(validateSpec({ ...doc, pages: [{ theme: {}, nodes: [{ id: "a", label: "A" }] }] }).errors, ["pages[0].theme: is shared by every page; set it on the document"]);
});

test("image nodes embed their picture, contained or cropped", () => {
  const image = { id: "logo", type: "image", label: "Company logo", src: PIXEL, x: 10, y: 20, width: 240, height: 120 };
  assert.deepEqual(validateSpec({ title: "x", nodes: [image] }).errors, []);
  const svg = renderDiagram({ title: "x", nodes: [image, { ...image, id: "photo", fit: "cover", border: true, src: "https://example.com/a.png" }] });
  assert.ok(svg.includes(`<image x="10" y="20" width="240" height="120" href="${PIXEL}" preserveAspectRatio="xMidYMid meet"><title>Company logo</title></image>`));
  assert.match(svg, /href="https:\/\/example\.com\/a\.png" preserveAspectRatio="xMidYMid slice"/);

  const errors = validateSpec({ title: "x", nodes: [
    { id: "a", type: "image", label: "A" },
    { id: "b", type: "image", label: "B", src: "javascript:alert(1)" },
    { id: "c", type: "image", label: "C", src: "http://example.com/a.png", fit: "stretch", border: "yes" },
  ] }).errors;
  assert.ok(errors.includes("nodes[0].src: is required for an image node"), errors.join("\n"));
  assert.ok(errors.some((error) => error.startsWith("nodes[1].src: must be a base64 data:image URI")));
  assert.ok(errors.some((error) => error.startsWith("nodes[2].src:")));
  assert.ok(errors.includes("nodes[2].fit: must be one of contain, cover"));
  assert.ok(errors.includes("nodes[2].border: must be a boolean"));

  const unsafe = renderDiagram({ title: "x", nodes: [{ ...image, src: "javascript:alert(1)\"><script>" }] });
  assert.doesNotMatch(unsafe, /<image|javascript:|<script>/, "an unsupported source draws an empty frame");
  assert.match(unsafe, /stroke-dasharray="6 5"/);
});

test("a presentation can run without animation, and the viewer can switch it", () => {
  assert.equal(interactiveData(spec()).presentation.animate, true);
  const still = spec({ presentation: { animate: false }, theme: harmonize(["#294594"], { mode: "light" }) });
  assert.deepEqual(validateSpec(still).errors, []);
  assert.deepEqual(validateSpec(spec({ presentation: { animate: "no" } })).errors, ["presentation.animate: must be a boolean"]);
  assert.equal(interactiveData(still).presentation.animate, false);
  const page = renderInteractive(still);
  assert.match(page, /data-act="motion" aria-label="Animations off" title="Animations off" aria-pressed="false"/);
  assert.ok(page.includes(`.dti-stage{background:${still.theme.canvas}}`), "the stage takes the palette's background");
  assert.match(renderInteractive(spec()), /data-act="motion"[^>]*aria-pressed="true"/);
  assert.doesNotMatch(renderInteractive(spec()), /\.dti-stage\{background:#/);
});

test("exported pages wear the diagram palette around it too", () => {
  const preset = themePresets.find((item) => item.id === "blue-gold");
  const page = renderInteractive(spec({ theme: preset.light }));
  assert.match(page, /<meta name="color-scheme" content="light">/);
  assert.ok(page.includes(":root{color-scheme:light;--c:#F4F6FA;--s:#FFFFFF;"), "bars, panels and menus take the palette");
  assert.ok(page.includes("--a:#0A327A;--a2:#EAB424;"));
  const dark = renderInteractive(spec({ theme: preset.dark }));
  assert.ok(dark.includes(":root{color-scheme:dark;--c:#061A40;--s:#0A327A;"));
  const plain = renderInteractive(spec());
  assert.match(plain, /<meta name="color-scheme" content="dark">/);
  assert.doesNotMatch(plain, /--c:#F4F6FA|.dti-stage{background:#/, "without a palette the page keeps its colours");
  const html = renderHtml(spec({ theme: preset.light }));
  assert.ok(html.includes(".logo-a{fill:#0A327A}.eyebrow{color:#0A327A}") && html.includes("body{background-color:#F4F6FA;"));
  assert.equal(pageColors(null), null);
  assert.equal(pageColors({ accent: "#EAB424" }).canvas, "#101214", "missing colours fall back to the main palette");
});

test("terminal lines keep their colour when edited as text", () => {
  const lines = [{ command: "npm run check" }, { text: "✓ specification is valid", tone: "accent" }, { text: "Generated", tone: "strong" }, { text: "note", tone: "muted" }, "plain", { banner: "Welcome" }];
  const text = M.formatTerminal(lines);
  assert.equal(text, ["$ npm run check", "+ ✓ specification is valid", "* Generated", "~ note", "plain", "# Welcome"].join("\n"));
  assert.deepEqual(M.parseTerminal(text), lines);
  const spec = { title: "t", nodes: [{ id: "term", type: "terminal", label: "Shell", lines }] };
  const green = M.setLineTone(spec, "term", 4, "accent");
  assert.deepEqual(green.nodes[0].lines[4], { text: "plain", tone: "accent" });
  assert.equal(M.setLineTone(green, "term", 4, "output").nodes[0].lines[4], "plain");
  assert.deepEqual(M.setLineTone(spec, "term", 0, "accent").nodes[0].lines[0], { command: "npm run check" }, "commands keep their accent prompt");
  assert.equal(spec.nodes[0].lines[4], "plain", "input is not mutated");
  assert.deepEqual(validateSpec(green).errors, []);
  for (const key of ["term.title", "term.output", "term.accent", "term.strong", "term.muted", "term.hint"]) assert.ok(dictionaryKeys.en.includes(key) && dictionaryKeys.es.includes(key), key);
});

test("the editor strings for images, palettes and animation exist in both languages", () => {
  const keys = ["pal.presets", ...themePresets.map((item) => `pal.preset.${item.id}`), "f.presentationAnimate", "f.fit", "f.border", "act.imageReplace", "act.imagePalette", "library.upload", "pal.title", "pal.hint", "pal.fromImage", "pal.reset", "pal.picked", "pal.pickHint", "toast.paletteApplied", "toast.image"];
  for (const key of [...keys, ...palette.map((item) => `pal.${item.id}`)]) {
    assert.ok(dictionaryKeys.en.includes(key) && dictionaryKeys.es.includes(key), key);
  }
});

test("library text styles restyle a text that already exists", () => {
  assert.deepEqual(M.textStyleKeys, ["text-heading", "text-subheading", "text-paragraph", "text-eyebrow", "text-animated", "text-typewriter"]);
  const spec = { title: "t", nodes: [{ id: "t1", type: "text", label: "Las palabras aparecen una a una", x: 40, y: 80, width: 600, height: 24, size: 11, weight: 500, font: "mono", uppercase: true, tracking: 0.16, color: "accent" }] };
  assert.equal(M.textStyleOf(spec.nodes[0]), "text-eyebrow");

  const animated = M.applyTextStyle(spec, "t1", "text-animated").nodes[0];
  assert.equal(animated.label, "Las palabras aparecen una a una", "the words stay");
  assert.deepEqual([animated.x, animated.y, animated.width], [40, 80, 600], "position and width stay");
  assert.deepEqual([animated.size, animated.weight, animated.font], [36, 700, "display"]);
  assert.equal(animated.uppercase, undefined, "values of the old style are cleared");
  assert.equal(animated.color, undefined);
  assert.deepEqual(animated.textMotion, { by: "word", effect: "rise" });
  assert.deepEqual(animated.marks, [{ unit: "word", index: 1, color: "accent" }], "the second word takes the accent");
  assert.ok(animated.height >= 36 * 1.3, "the box grows to fit one line");
  assert.equal(M.textStyleOf(animated), "text-animated");

  const heading = M.applyTextStyle({ title: "t", nodes: [animated] }, "t1", "text-heading").nodes[0];
  assert.equal(heading.textMotion, undefined);
  assert.deepEqual(heading.marks, animated.marks, "words coloured by hand keep their colour");
  assert.equal(M.textStyleOf(heading), "text-heading");
  assert.equal(M.textStyleOf({ ...heading, size: 50 }), null, "a change by hand is no longer a style");
  assert.equal(spec.nodes[0].size, 11, "input is not mutated");
  assert.deepEqual(M.applyTextStyle(spec, "t1", "chart-bar"), spec, "only text styles apply");
  assert.deepEqual(validateSpec({ title: "t", nodes: [heading] }).errors, []);
  for (const key of ["tstyle.title", "tstyle.hint"]) assert.ok(dictionaryKeys.en.includes(key) && dictionaryKeys.es.includes(key), key);
});
