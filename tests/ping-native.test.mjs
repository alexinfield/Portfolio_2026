// Run after npm run build:github.
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const draft = "../gh-pages";
const read = path => readFile(new URL(path, import.meta.url), "utf8");
const page = await read(draft + "/projects/ping/index.html");
const slides = JSON.parse(await read("../content/ping.json"));

test("Ping's headings, lists and lines retain all 17 panels in order", () => {
  assert.doesNotMatch(page, /\/ping\/media\/|class="case-text"/);
  assert.equal(page.match(/<h1\b/g)?.length, 1);
  assert.match(page, /<h1\b[^>]*>Ping<br\/><\/h1>/);
  assert.equal(page.match(/<li\b[^>]*data-role="list"/g)?.length, 7);
  assert.equal(slides.length, 17);
  assert.deepEqual(Array.from(page.matchAll(/ data-slide="([^"]+)"/g), m => m[1]), slides.map(s => s.id));
  const copy = Array.from(page.matchAll(/<(\w+) class="nc-text [^>]*>([\s\S]*?)<\/\1>/g), m =>
    m[2].replace(/<[^>]*>/g, "").replaceAll("&#x27;", "'").replaceAll("&quot;", '"')
      .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&"));
  for (const phrase of ["parents’ worries", "Child’s pocket", "tool that treats kids", "The parents’ companion app", "Refined sketches → Final CAD"]) {
    assert.ok(copy.some(text => text.includes(phrase)), phrase);
  }
  assert.equal(copy.join("\n"), slides.flatMap(s => s.text.map(t => t.words)).join("\n"));
});

test("Ping has three deferred players and every picture, crop and poster ships", async () => {
  const files = [];
  for (const slide of slides) {
    if (slide.film) files.push(slide.film.web + ".mp4", slide.film.web + ".jpg");
    for (const { svg, web } of slide.pictures) {
      if (svg) files.push(svg);
      if (!web) continue;
      for (const w of web.widths) files.push(web.base + "-" + w + ".avif", web.base + "-" + w + ".webp");
      files.push(web.base + "-" + web.width + ".jpg");
    }
  }
  assert.equal(page.match(/<picture\b/g)?.length, 33);
  assert.equal(page.match(/<video\b[^>]*data-lazy-video="true"[^>]*preload="none"/g)?.length, 3);
  assert.equal(page.match(/ data-video-toggle=/g)?.length, 3);
  for (const file of files) {
    assert.ok(page.includes(file), file);
    await access(new URL(draft + file, import.meta.url));
  }
});
