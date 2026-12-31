// Run after npm run build:github.
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const draft = new URL("../gh-pages/", import.meta.url);
const slides = JSON.parse(await readFile(new URL("../content/mode.json", import.meta.url), "utf8"));
const page = await readFile(new URL("projects/mode/index.html", draft), "utf8");

test("All 17 panels retain their text, spaces and breaks in reading order", () => {
  assert.equal(page.match(/<h1\b/g)?.length, 1);
  assert.match(page, /<h1\b[^>]*>Folio<br\/><\/h1>/);
  assert.equal(slides.length, 17);
  assert.deepEqual(Array.from(page.matchAll(/ data-slide="([^"]+)"/g), m => m[1]), slides.map(s => s.id));
  const rendered = Array.from(page.matchAll(/ class="nc-text [^>]*>([^<]*)</g), m => m[1]).join("\n");
  assert.equal(rendered, slides.flatMap(s => s.text.map(t => t.words)).join("\n"));
  for (const text of ["Americans", "Design Process", "Design Criteria", "Folio’s"]) assert.ok(rendered.includes(text));
  assert.doesNotMatch(page, /<video\b|class="case-text"|\/mode\/media\//);
});

test("Each of the 19 originals has alt text, responsive sources and a local JPEG fallback", async () => {
  const photos = slides.flatMap(s => s.pictures);
  assert.equal(new Set(photos.map(p => p.sha256)).size, 19);
  assert.deepEqual(Array.from(page.matchAll(/<img\b[^>]* alt="([^"]+)"/g), m => m[1]), photos.map(p => p.alt));
  for (const { web } of photos) {
    const files = web.widths.flatMap(w => [`${web.base}-${w}.avif`, `${web.base}-${w}.webp`]);
    for (const file of [...files, `${web.base}-${web.width}.jpg`]) {
      assert.ok(page.includes(file), file);
      await access(new URL(file.slice(1), draft));
    }
  }
});
