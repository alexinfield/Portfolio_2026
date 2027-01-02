// Run after npm run build:github.
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

const draft = "../gh-pages";
const read = path => readFile(new URL(path, import.meta.url), "utf8");
const page = await read(draft + "/projects/ping/index.html");
const slides = JSON.parse(await read("../content/ping.json"));
const process = JSON.parse(await read("../content/ping-process.json"));
const cut = page.indexOf('<section class="pp ');

test("Ping's headings, lists and lines retain all 15 panels in order", () => {
  assert.doesNotMatch(page, /\/ping\/media\/|class="case-text"/);
  assert.equal(page.match(/<h1\b/g)?.length, 1);
  assert.match(page, /<h1\b[^>]*>Ping<br\/><\/h1>/);
  assert.equal(page.match(/<li\b[^>]*data-role="list"/g)?.length, 7);
  assert.equal(slides.length, 15);
  assert.deepEqual(Array.from(page.matchAll(/ data-slide="([^"]+)"/g), m => m[1]), slides.map(s => s.id));
  const copy = Array.from(page.matchAll(/<(\w+) class="nc-text [^>]*>([\s\S]*?)<\/\1>/g), m =>
    m[2].replace(/<[^>]*>/g, "").replaceAll("&#x27;", "'").replaceAll("&quot;", '"')
      .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&"));
  for (const phrase of ["parents’ worries", "Child’s pocket", "tool that treats kids", "The parents’ companion app"]) {
    assert.ok(copy.some(text => text.includes(phrase)), phrase);
  }
  assert.equal(copy.join("\n"), slides.flatMap(s => s.text.map(t => t.words)).join("\n"));
});

test("Ping has five deferred players and every picture, crop and poster ships", async () => {
  const files = [];
  for (const slide of slides) {
    if (slide.film) files.push(slide.film.web + ".mp4", slide.film.web + "-2560.mp4", slide.film.web + "-poster.webp");
    for (const { svg, web } of slide.pictures) {
      if (svg) files.push(svg);
      if (!web) continue;
      for (const w of web.widths) files.push(web.base + "-" + w + ".avif", web.base + "-" + w + ".webp");
      files.push(web.base + "-" + web.width + ".jpg");
    }
  }
  const pictures = slides.flatMap(s => s.film ? [] : s.pictures).length;
  assert.equal(page.match(/<picture\b/g)?.length, pictures);
  assert.equal(page.match(/<video\b[^>]*data-lazy-video="true"[^>]*preload="none"/g)?.length, 5);
  assert.equal(page.match(/<source media="\(max-width:767px\)" data-src=/g)?.length, 3);
  assert.equal(page.match(/ data-video-toggle=/g)?.length, 5);
  for (const file of files) {
    assert.ok(page.includes(file), file);
    await access(new URL(draft + file, import.meta.url));
  }
});

test("The process section closes the page in place of the two old panels", async () => {
  assert.ok(cut > page.lastIndexOf('data-slide="ping-15"'));
  const part = page.slice(cut, page.indexOf('class="portfolio-case-navigation"'));
  assert.match(part, /<h2\b[^>]*>Process<\/h2>/);
  assert.equal(part.match(/<section class="pp /g)?.length, 17);
  // Both slideshows are the shared one, in reading order, and swipe without the script.
  assert.equal(part.match(/class="article-slideshow"/g)?.length, 2);
  assert.match(part, /<script type="module" src="[^"]*assets\/slideshow\/slideshow\.js/);
  await access(new URL(draft + "/assets/slideshow/slideshow.js", import.meta.url));
  assert.doesNotMatch(page, /design process available upon request/i);
  for (const [name, [width, height]] of Object.entries(process)) {
    const file = "/assets/ping/native/process/" + name + ".webp";
    assert.ok(part.includes(file), file);
    if (!name.endsWith("-poster")) assert.ok(part.includes(`width="${width}" height="${height}"`), name);
    await access(new URL(draft + file, import.meta.url));
  }
  const larger = JSON.parse(await read("../content/ping-process-widths.json"));
  for (const [name, { widths }] of Object.entries(larger)) for (const w of widths) {
    const file = `/assets/ping/native/process/${name}-${w}.webp`;
    assert.ok(part.includes(`${file} ${w}w`), file);
    await access(new URL(draft + file, import.meta.url));
  }
  for (const file of ["attach.mp4", "sos.mp4"]) {
    assert.ok(part.includes("/assets/ping/native/process/" + file), file);
    await access(new URL(draft + "/assets/ping/native/process/" + file, import.meta.url));
  }
  // The nine button designs are one picture with one description.
  const silent = part.match(/<img\b[^>]*>/g).filter(tag => !/ alt="[^"]{10,}"/.test(tag));
  assert.equal(silent.length, 9);
  for (const tag of silent) assert.match(tag, /process\/face-[a-i]\.webp"/);
  assert.match(part, /role="img" aria-label="Nine three-button designs/);
});
