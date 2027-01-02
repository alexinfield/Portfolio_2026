// Run after npm run build:github.
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const read = relative => readFile(new URL(relative, import.meta.url), "utf8");
const slides = JSON.parse(await read("../content/luma.json"));
const added = JSON.parse(await read("../content/luma-added.json"));
const page = await read("../gh-pages/projects/luma/index.html");
const unescapeText = value => value.replaceAll("&#x27;", "'").replaceAll("&quot;", '"')
  .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");

test("The static page contains one title, every panel and all the original lines in order", () => {
  assert.equal(page.match(/<h1\b/g)?.length, 1);
  assert.match(page, /<h1\b[^>]*>Luma<br\/><\/h1>/);
  assert.deepEqual(Array.from(page.matchAll(/ data-slide="([^"]+)"/g), m => m[1]), slides.flatMap(({ id }) =>
    id === "swipe" ? ["live", id] : id === "configure" ? ["feel", id, "closeup", "opens"] : id === "kitchen" ? ["inside", "wall", id] : [id]));
  const lines = Array.from(page.matchAll(/ class="nc-text [^>]*>([^<]*)</g), m => unescapeText(m[1]));
  assert.equal(lines.join("\n"), slides.flatMap(s => s.text.map(t => t.words)).join("\n"));
  assert.equal(page.match(/class="luma-leaders"/g)?.length, 2);
  assert.match(page, /data-scroll-sequence/);
  const poster = page.match(/<source type="image\/avif" srcset="([^"]+\/001\.avif[^"]*)"/)?.[1];
  assert.ok(poster);
  const preload = page.match(/<link [^>]*rel="preload"[^>]*as="image"[^>]*>/i)?.[0];
  assert.ok(preload?.includes(`imagesrcset="${poster}"`));
  assert.ok(preload.includes('media="(prefers-reduced-motion: no-preference)"'));
  assert.ok(page.indexOf(preload) < page.indexOf('as="font"'));
  assert.match(page, /data-video-toggle/);
  assert.match(page, /<noscript><p class="media-noscript">.*?\.mp4"/);
});

test("The working dials wait, and the cutaways name every number", async () => {
  for (const name of ["live", "feel"]) {
    assert.match(page, new RegExp(`<iframe title="[^"]+" data-src="[^"]*/assets/luma/dials/${name}\\.html"`));
    await access(new URL(`../gh-pages/assets/luma/dials/${name}.html`, import.meta.url));
  }
  assert.doesNotMatch(page, /<iframe\b[^>]*\ssrc=/);
  for (const name of ["inside", "wall"]) {
    const part = page.slice(page.indexOf(`data-slide="${name}"`)).split("</section>")[0];
    assert.equal(part.match(/<i style=/g)?.length, 9);
    assert.equal(part.match(/<li>/g)?.length, 9);
  }
  assert.equal(page.match(/data-scroll-sequence/g)?.length, 2);
});

test("Every native picture and fallback ships with the local page", async () => {
  async function check(path) {
    assert.ok(page.includes(path), path);
    await access(new URL("../gh-pages" + path, import.meta.url));
  }
  for (const { web, svg } of [...slides.flatMap(s => s.pictures), added.closeup, added.inside, added.wall]) {
    if (svg) await check(svg);
    if (!web) continue;
    for (const width of web.widths) {
      for (const ext of ["avif", "webp"]) await check(web.base + "-" + width + "." + ext);
    }
    await check(web.base + "-" + web.widths.at(-1) + ".jpg");
  }
});
