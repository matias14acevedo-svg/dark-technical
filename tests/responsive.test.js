// Own music from a file, and the layouts that must fit a phone: the editor's
// toolbar, the interactive page and the gallery's navigation.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DEFAULT_MUSIC_VOLUME, FILE_MUSIC_GAIN, fileTrackName, isAudioDataUri, isFileTrack, musicOptions } from "../src/generator/music.js";
import { renderInteractive } from "../src/generator/interactive.js";
import { validateSpec } from "../src/generator/validate.js";
import { interactiveStyles } from "../src/interactive/styles.js";
import { runtime } from "../src/interactive/runtime.js";
import { dictionaryKeys } from "../editor/i18n.js";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const base = { title: "Own music", width: 600, height: 300, nodes: [{ id: "a", label: "A" }] };
const song = "data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//8=";

test("a track can be the user's own file, named file:Name", () => {
  assert.equal(isFileTrack("file:Mi cancion demo"), true);
  for (const bad of ["file:", "file:../x", "file:a<b", "piano", `file:${"x".repeat(65)}`, 3]) assert.equal(isFileTrack(bad), false, String(bad));
  assert.equal(fileTrackName("file:Theme_01.v2"), "Theme_01.v2");
  assert.deepEqual(musicOptions({ ...base, music: "file:Theme" }), { track: "file:Theme", volume: DEFAULT_MUSIC_VOLUME });
  assert.deepEqual(musicOptions({ ...base, music: { track: "file:Theme", volume: 0.7 } }), { track: "file:Theme", volume: 0.7 });
  assert.ok(FILE_MUSIC_GAIN > 0 && FILE_MUSIC_GAIN < 1, "a recorded song plays under a built-in track's level");
});

test("the file form validates and is in the schema", () => {
  assert.equal(validateSpec({ ...base, music: "file:Theme" }).ok, true);
  assert.equal(validateSpec({ ...base, music: { track: "file:Theme", volume: 0.5 } }).ok, true);
  for (const bad of ["file:", "file:a/b", { track: "file:a<b" }]) assert.equal(validateSpec({ ...base, music: bad }).ok, false, JSON.stringify(bad));
  const schema = JSON.parse(read("schema/diagram.schema.json"));
  const own = schema.$defs.music.oneOf.find((option) => option.pattern);
  assert.ok(own && new RegExp(own.pattern).test("file:Theme") && !new RegExp(own.pattern).test("file:a/b"));
  assert.ok(schema.$defs.music.oneOf.find((option) => option.type === "object").properties.track.anyOf.some((option) => option.pattern === own.pattern));
});

test("the page embeds the song only when the editor passes it, and plays it without the engine", () => {
  const spec = { ...base, music: "file:Theme" };
  const silent = renderInteractive(spec);
  assert.doesNotMatch(silent, /data-act="sound"/, "no file, no music and no sound button");
  assert.doesNotMatch(renderInteractive(spec, { musicSource: "https://example.com/a.mp3" }), /example\.com/, "only a data URI goes in");
  const page = renderInteractive(spec, { musicSource: song });
  assert.match(page, /data-act="sound"/);
  assert.ok(page.includes(`"src":"${song}"`));
  assert.match(page, new RegExp(`"gain":${FILE_MUSIC_GAIN}`));
  assert.doesNotMatch(page, /window\.GSMusic=/, "a song needs no composed music");
  assert.equal(isAudioDataUri(song), true);
  assert.equal(isAudioDataUri("data:text/html;base64,PGI+"), false);
  // The runtime plays it with an Audio element and nothing from the network.
  const source = runtime.toString();
  assert.match(source, /new Audio\(data\.music\.src\)/);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest/);
});

test("the editor offers upload and removal in the music menu, in both languages", () => {
  const editor = read("editor/editor.js");
  assert.match(editor, /musicInput\.accept = "\.mp3,\.m4a,\.aac,\.wav,\.ogg,\.oga,\.opus,\.flac,\.webm,audio\/\*"/);
  assert.match(editor, /createObjectStore\("music", \{ keyPath: "name" \}\)/, "kept in the browser beside the typefaces");
  assert.match(editor, /musicSource: musicSourceOf\(spec\)/);
  for (const key of ["music.add", "music.remove", "music.file", "music.missing", "toast.musicAdded", "toast.musicBad", "toast.musicRemoved", "toast.musicMissing", "tool.more"]) {
    assert.ok(dictionaryKeys.en.includes(key) && dictionaryKeys.es.includes(key), key);
  }
  const words = read("editor/i18n.js");
  assert.match(words, /"toast.musicAdded": "[^"]*rights/);
  assert.match(words, /"toast.musicAdded": "[^"]*derecho/);
});

test("the editor's toolbar fits a phone: no sideways scroll, a More menu for the rest", () => {
  const html = read("editor/index.html");
  assert.match(html, /data-act="more"/);
  assert.match(html, /viewport-fit=cover/);
  const css = read("editor/editor.css");
  assert.doesNotMatch(css, /\.ed-tools \{[^}]*overflow-x: auto/, "the toolbar no longer scrolls sideways");
  assert.match(css, /\.ed-tools > \.ed-btn \{ flex: 1 1 0;/);
  assert.match(css, /@media \(max-width: 1240px\)[^}]*\.ed-tools \[data-act="snap"\]/);
  assert.match(read("editor/editor.js"), /^ {2}more: \(button\) => openMenu\(button,/m);
});

test("the interactive page fits a phone", () => {
  const page = renderInteractive(base);
  assert.match(page, /viewport-fit=cover/);
  assert.match(page, /class="dti-btn dti-btn--text dti-btn--accent dti-present"[^>]*aria-label="Present"/, "Present keeps a name when only its icon shows");
  assert.match(interactiveStyles, /\.dti-tools\{order:3;flex:1 1 100%/);
  assert.match(interactiveStyles, /\.dti-menu,\.dti-search\{top:auto;left:8px;right:8px;bottom:calc\(8px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(runtime.toString(), /fullscreenEnabled/);
});

test("the gallery folds its links behind a menu button on every page", () => {
  for (const file of ["index", "icons", "illustrations"]) {
    const html = read(`gallery/${file}.html`);
    assert.match(html, /<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-nav">/, file);
    assert.match(html, /<nav class="nav" id="primary-nav" aria-label="Primary">/, file);
    assert.match(html, /<script src="nav\.js" defer><\/script>/, file);
    assert.match(html, /<a href="illustrations\.html"( aria-current="page")?>Illustrations<\/a>/, file);
  }
  const css = read("gallery/style.css");
  assert.doesNotMatch(css, /\.nav a:not\(\.nav__cta\) \{ display: none; \}/, "phones keep the links, behind the menu");
  assert.match(css, /\.nav-open \.nav \{ display: grid; \}/);
});

test("the real-time recorder never waits for its start without drawing, and a silent video says why", () => {
  const editor = read("editor/editor.js");
  assert.doesNotMatch(editor, /await started;/, "with an audio track the browser may announce the start late");
  assert.match(editor, /tone\.connect\(hush\)\.connect\(destination\)/, "the audio track sends samples from the start");
  assert.match(editor, /"toast\.videoSilent"/);
  for (const lang of ["en", "es"]) assert.ok(dictionaryKeys[lang].includes("toast.videoSilent"), lang);
});

test("Safari: the export starts its sound in the tap, and the AAC track stays standard", () => {
  const editor = read("editor/editor.js");
  // The audio context is made in the click, before the frames are prepared.
  assert.match(editor, /if \(soundTimeline\(spec\) \|\| musicOptions\(spec\)\) unlockExportAudio\(\);\n {4}try \{\n {6}const \{ blob, extension, silent \} = await videoBlob/);
  assert.match(editor, /if \(soundTimeline\(spec\) \|\| musicOptions\(spec\)\) unlockExportAudio\(\);\n {2}try \{\n {4}const \{ blob, extension, silent \} = await videoBlob/);
  assert.match(editor, /navigator\.audioSession\.type = "playback"/, "sound with the ring switch on silent");
  assert.match(editor, /data\[0\] === 0xff && \(data\[1\] & 0xf0\) === 0xf0/, "ADTS headers are stripped");
  assert.match(editor, /description\[0\] >> 3 === 2/, "only a plain AAC-LC config goes in as is");
  for (const lang of ["en", "es"]) assert.ok(dictionaryKeys[lang].includes("toast.videoNoAudio"), lang);
  assert.match(runtime.toString(), /navigator\.audioSession\.type = "playback"/);
});
