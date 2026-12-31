// The four text pages are native; Niche and Hyphae Light still use their slides.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

for (const slug of ["luma", "mode", "molekule-go", "ping", "niche", "hyphae"]) {
  test(`${slug} keeps its address, header and next project links`, async () => {
    const html = await readFile(new URL(`../gh-pages/projects/${slug}/index.html`, import.meta.url), "utf8");
    assert.equal(html.includes('class="nc-stage"'), !["niche", "hyphae"].includes(slug));
    assert.ok(html.includes(`<link rel="canonical" href="https://alexinfield.com/projects/${slug}/"/>`));
    assert.match(html, /<header\b/);
    assert.match(html, /class="portfolio-case-navigation"/);
    assert.match(html, /tab-icon\.png/);
  });
}
