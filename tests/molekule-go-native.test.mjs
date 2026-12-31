// Run after npm run build:github.
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../gh-pages/", import.meta.url);
const draft = new URL("projects/molekule-go/", root);
const slides = JSON.parse(await readFile(new URL("../content/molekule-go.json", import.meta.url)));
const page = await readFile(new URL("index.html", draft), "utf8");

test("all 18 panels keep their order and live copy", () => {
  const ids = [...page.matchAll(/data-slide="([^"]+)"/g)].map(match => match[1]);
  assert.equal(ids.length, 18);
  assert.deepEqual(ids, slides.map(slide => slide.id));
  assert.equal(page.match(/<h1\b/g)?.length, 1);
  assert.match(page, /<h1\b[^>]*>Molekule Go<br\/><\/h1>/);
  const words = [...page.matchAll(/class="nc-text [^"]*"[^>]*>([^<]*)</g)].map(match => match[1]);
  assert.deepEqual(words.sort(), slides.flatMap(slide => slide.text.map(text => text.words)).sort());
  assert.ok(words.some(text => text.endsWith("businesses.")));
  const lists = [...page.matchAll(/<ul [^>]*class="nc-columns"[^>]*>([\s\S]*?)<\/ul>/g)];
  assert.deepEqual(lists.map(match => match[1].match(/<li>/g).length), [3, 4, 3, 3]);
  assert.match(lists[2][1], />Pro<[\s\S]*>Mini<[\s\S]*>\?\?\?</);
  assert.match(lists[3][1], />Good<[\s\S]*>Moderate<[\s\S]*>Unhealthy</);
  assert.doesNotMatch(page, /assets\/molekule-go\/media\//);
});

test("every image variant, film and scroll sequence is in the export", async () => {
  for (const { web, film, svg } of slides.flatMap(slide => slide.pictures)) {
    const files = [];
    if (web) {
      for (const w of web.widths) {
        for (const ext of ["avif", "webp"]) files.push(`${web.base}-${w}.${ext}`);
      }
      files.push(`${web.base}-${web.width}.jpg`);
    }
    if (film) files.push(film + ".jpg", film + ".mp4", film + ".webm");
    if (svg) files.push(svg);
    for (const file of files) {
      assert.ok(page.includes(file), file);
      await access(new URL(file.slice(1), root));
    }
  }
  assert.equal(page.match(/<video\b/g)?.length, 2);
  for (const [tag] of page.matchAll(/<img\b[^>]+>/g)) assert.match(tag, / alt="/);
  const config = JSON.parse(page.match(/class="ss-config">([^<]+)</)[1]);
  assert.equal(config.count, 90);
  for (const { path } of Object.values(config.sets)) {
    for (const ext of config.formats) {
      for (let i = 1; i <= config.count; i++) {
        await access(new URL(`${path}/${ext}/${String(i).padStart(3, "0")}.${ext}`, draft));
      }
    }
  }
});
