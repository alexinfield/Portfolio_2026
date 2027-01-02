import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { applyExtendBlur } from "./extend-blur.mjs";
import { copyDraftTree } from "./draft-media-copy.mjs";
import { secureHtml } from "./meta-security.mjs";
import { pruneSourceImages } from "./prune-source-images.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const native = process.env.PORTFOLIO_NATIVE !== "false";
const output = join(root, process.env.PORTFOLIO_EXPORT_DIR || "gh-pages");
const siteOrigin = (process.env.PORTFOLIO_SITE_ORIGIN ?? "https://alexinfield.com").replace(/\/+$/, "");
const allowIndexing = process.env.PORTFOLIO_ALLOW_INDEXING === "true";
// Embed the exact cleared phone derivative in the document. This removes a
// separate critical image request without changing a pixel or the desktop set.
const moleculeCover = JSON.parse(await readFile(join(root,"lib/project-media.json"),"utf8"))["molekule-go"][0].source.replace(/\.[^.]+$/, "-w768.webp");
const moleculeCoverBytes = await readFile(join(root,"public",moleculeCover));
if (moleculeCoverBytes.length > 60000) throw Error("Critical phone cover exceeds inline budget");
const moleculeCoverInline = `data:image/webp;base64,${moleculeCoverBytes.toString("base64")}`;
const basePath = process.env.PORTFOLIO_BASE_PATH ?? "";
if (!["", "/next"].includes(basePath) || (basePath && allowIndexing)) throw new Error("Invalid private export configuration");
const mount = value => !basePath || value === basePath || value.startsWith(basePath+"/") ? value : basePath+value;
const projectSlugs = ["ping", "molekule-go", "luma", "niche", "hyphae", "mode"];
const routes = [
  "/",
  "/personal",
  "/info",
  ...projectSlugs.map((slug) => `/projects/${slug}`),
];
// Self-contained pages kept whole in public/projects/; only the sitemap needs their addresses.
const standalone = ["/projects/desk-pen", "/projects/glass-tree"];
const redirects = [
  { route: "/etc", target: "/personal", relativeTarget: "../personal/" },
  { route: "/play", target: "/personal", relativeTarget: "../personal/" },
  { route: "/projects/pillar", target: "/projects/niche", relativeTarget: "../niche/" },
  { route: "/projects/furniture", target: "/projects/mode", relativeTarget: "../mode/" },
  { route: "/practice", target: "/personal", relativeTarget: "../personal/" },
  { route: "/projects/folio", target: "/projects/mode", relativeTarget: "../mode/" },
];

const workerUrl = new URL(`../dist/server/index.js?export=${Date.now()}`, import.meta.url);
const { default: worker } = await import(workerUrl.href);

await rm(output, { recursive: true, force: true });
if (process.env.PORTFOLIO_DRAFT_LINK_MEDIA === "true") {
  await copyDraftTree(join(root, "public"), join(root, "dist/client"));
  await copyDraftTree(join(root, "dist/client"), output);
} else await cp(join(root, "dist/client"), output, { recursive: true });
for(const name of ["_headers",".assetsignore",".vite"])await rm(join(output,name),{recursive:true,force:true});

// Hidden Personal entries keep their record and media in the repository, but
// media used only by hidden entries is never published. Retired media (kept
// files no entry references any more) is withheld the same way.
const personalPackage = JSON.parse(await readFile(join(root, "lib/personal.json"), "utf8"));
const mediaSources = item => [item.cover, ...item.gallery].flatMap(function sources(media) {
  return [media.src, ...(media.variants ?? []).map(variant => variant.src), ...(media.poster ? sources(media.poster) : [])];
});
const publishedMedia = new Set(personalPackage.items.filter(item => !item.hidden).flatMap(mediaSources));
const withheldMedia = [...new Set([...personalPackage.items.filter(item => item.hidden).flatMap(mediaSources), ...(personalPackage.retired_media ?? [])])].filter(source => !publishedMedia.has(source));
for (const source of withheldMedia) await rm(join(output, "assets/personal", source), { force: true });

// Vite emits imported fonts beside the generated stylesheet but keeps a
// root-relative /assets URL. Make those generated URLs stylesheet-relative so
// the same build works on both the custom domain and GitHub's repository path.
const generatedAssets = join(output, "assets");
let relativePreloadHelpers = 0;
for (const entry of await readdir(generatedAssets, { withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const assetPath = join(generatedAssets, entry.name);

  if (entry.name.endsWith(".css")) {
    const css = await readFile(assetPath, "utf8");
    const patchedCss = css
      .replace(/url\((["']?)\/assets\//g, "url($1./");
    await writeFile(assetPath, patchedCss);
  }

  if (entry.name.endsWith(".js")) {
    const javascript = await readFile(assetPath, "utf8");
    const patched = javascript.replaceAll(
      "return`/`+e",
      "return new URL(`../${e}`,import.meta.url).href",
    );
    if (patched !== javascript) {
      relativePreloadHelpers += 1;
      await writeFile(assetPath, patched);
    }
  }
}

if (!basePath && relativePreloadHelpers === 0) {
  throw new Error("Could not make Vite's dynamic preload helper repository-path-safe");
}

// Fixed script URLs are cached for up to 10 minutes on GitHub Pages; stamp each
// reference with the exported file's content hash so HTML and scripts always match.
const scriptVersions = {};
for (const [name, path] of [["portfolio-runtime.js", "portfolio-runtime.js"], ["portfolio-analytics.js", "portfolio-analytics.js"], ["scroll-sequence.js", "assets/scroll-sequence/scroll-sequence.js"], ["scroll-sequence.css", "assets/scroll-sequence/scroll-sequence.css"], ["extend.js", "assets/eb/extend.js"], ["extend.css", "assets/eb/extend.css"]]) {
  scriptVersions[name] = createHash("sha256").update(await readFile(join(output, path))).digest("hex").slice(0, 8);
}
const versionScripts = html => html.replace(/(portfolio-(?:runtime|analytics)\.js|scroll-sequence\.(?:js|css))(?=\\?["'])/g, name => `${name}?v=${scriptVersions[name]}`);

// Extend blur fields (scripts/extend-fields/gen_fields.py writes lib/extend-fields.json offline).
const extendFields = JSON.parse(await readFile(join(root, "lib/extend-fields.json"), "utf8").catch(() => "{}"));
const extendReport = {pages: {}, missing: []};
function withExtendBlur(html, route) {
  const rel = route === "/" ? "index.html" : `${route.slice(1)}/index.html`;
  const before = html;
  const { html: out, stats } = applyExtendBlur(html, rel, output, extendFields, basePath);
  extendReport.pages[rel] = stats;
  extendReport.missing.push(...stats.missingKeys.map(key => `${rel} ${key}`));
  if (!stats.media) return before;
  const at = basePath ? `${basePath}/assets/eb/` : `${relativeRoot(route)}assets/eb/`;
  return out
    .replace("</head>", `<link rel="stylesheet" href="${at}extend.css?v=${scriptVersions["extend.css"]}"/></head>`)
    // Discover the reveal controller before the body and its hydration work.
    .replace(/(<head>\s*<meta[^>]*charset[^>]*>)/i, `$1<script src="${at}extend.js?v=${scriptVersions["extend.js"]}" defer=""></script>`);
}

function relativeRoot(route) {
  if (route === "/" || route === "/404") return "./";
  if (route.startsWith("/projects/")) return "../../";
  return "../";
}

function staticHtml(html, route) {
  const base = relativeRoot(route);
  const canonicalPath = route === "/" ? "/" : route + "/";
  // Only the interactive shell pages hydrate. Cases/404 use the small static
  // appearance/media controller and retain native links without shipping React.
  const hydratedRoutes = new Set(native ? ["/personal"] : ["/personal", "/projects/hyphae"]);
  let result = hydratedRoutes.has(route.replace(/\/+$/, "") || "/")
    ? html
    : html
        .replace(/<script\s+id=["']_R_["'][^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(
          /<script>self\.__VINEXT_RSC_(?:PARAMS|NAV|CHUNKS|DONE)__[\s\S]*?<\/script>/gi,
          "",
        );

  if (!basePath) result = result
    .replace(/srcset=(["'])(.*?)\1/gi, (_match, quote, value) => {
      const rewritten = value.replace(/(^|,\s*)\/(?!\/)/g, `$1${base}`);
      return `srcset=${quote}${rewritten}${quote}`;
    })
    .replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*\/?>/gi, "")
    .replace(/\sdata-rsc-css-href=("[^"]*"|'[^']*')/gi, "")
    .replace(/\sdata-precedence=("[^"]*"|'[^']*')/gi, "")
    .replace(/(href|src|poster)=(['"])\/(?!\/)/gi, `$1=$2${base}`)
    .replaceAll('import("/assets/', `import("${base}assets/`)
    .replaceAll('"/assets/', `"${base}assets/`)
    .replaceAll('"/portfolio-runtime.js', `"${base}portfolio-runtime.js`)
    .replaceAll('"/tab-icon.png', `"${base}tab-icon.png`)
    .replaceAll('"/apple-touch-icon.png', `"${base}apple-touch-icon.png`)
    .replace(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/gi, "")
    .replace(/<link rel="canonical" href="[^\"]*"\/>/gi, "");

  if(basePath){
    result=result.replace(/<[^!][^>]*>/g,tag=>tag
      .replace(/(href|src|poster)=(["'])\/(?!\/)(.*?)\2/gi,(_m,attr,q,value)=>`${attr}=${q}${mount("/"+value)}${q}`)
      .replace(/srcset=(["'])(.*?)\1/gi,(_m,q,value)=>`srcset=${q}${value.replace(/(^|,\s*)\/(?!\/)([^,\s]+)/g,(_n,sep,path)=>sep+mount("/"+path))}${q}`));
    const navPattern=/self\.__VINEXT_RSC_NAV__=(\{[^<]*?\})(?=<\/script>)/;
    if(hydratedRoutes.has(route)){
      if(!navPattern.test(result))throw Error("Missing mounted hydration navigation state");
      result=result.replace(navPattern,(_m,json)=>{const nav=JSON.parse(json);nav.pathname=mount(route)+(route==="/"?"":"/");return "self.__VINEXT_RSC_NAV__="+JSON.stringify(nav).replaceAll("<","\\u003c");});
    }
  }
  result = result
    .replace(/<link\b[^>]*rel=["']modulepreload["'][^>]*\/?>/gi, "")
    .replace(/\sdata-rsc-css-href=("[^"]*"|'[^']*')/gi, "")
    .replace(/\sdata-precedence=("[^"]*"|'[^']*')/gi, "")
    .replace(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/gi, "")
    .replace(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi, "");

  const robots = allowIndexing ? "" : '<meta name="robots" content="noindex,nofollow"/>';
  result = result.replace(
    "</head>",
    `<link rel="canonical" href="${siteOrigin}${canonicalPath}"/>${robots}</head>`,
  );

  if (native && route === "/projects/luma") {
    // Start the dial before the two font preloads so it can paint without waiting for the reveal.
    // The reduced-motion poster uses the last frame instead.
    const frame = result.match(/<source type="image\/avif" srcset="([^"]+\/001\.avif[^"]*)"/)?.[1];
    if (!frame) throw new Error("Missing opening Luma frame");
    result = result.replace(/<meta name="viewport"[^>]*>/i, // after it, so a phone measures its own width
      `$&<link rel="preload" as="image" type="image/avif" imagesrcset="${frame}" imagesizes="100vw" media="(prefers-reduced-motion: no-preference)" fetchpriority="high"/>`);
  }

  if (route === "/projects/molekule-go") {
    // Panel 19 is many screens below the opening photograph. Its poster
    // must not compete with the actual first-screen LCP image.
    result = result.replace(/(<picture class="ss-poster">[\s\S]*?<img\b[^>]*?)fetchpriority="high"/,
      '$1loading="lazy" fetchpriority="low"');
  }
  if (!native && route === "/projects/molekule-go") {
    result = result.replace(/(<img\b[^>]*?)decoding="sync"/, '$1decoding="async"');
    // Keep the approved font preloads so the header is ready at first paint.
    const hero = /<link\b(?=[^>]*rel="preload")(?=[^>]*as="image")(?=[^>]*fetchPriority="high")[^>]*>/i.exec(result);
    if (hero) {
      const larger = hero[0].replace(relativeRoot(route)+moleculeCover.slice(1)+' 768w, ', '').replace('<link ', '<link media="(min-width: 960px)" ');
      result = result.replace(hero[0], '').replace(/(<head>\s*<meta[^>]*charset[^>]*>)/i, '$1'+larger);
    }
  }
  result = versionScripts(result);
  if (route === "/personal") {
    // Native server-rendered cards paint before React starts enhancing them.
    // Keep the bootstrap and all film/player handlers; focus/pointer input can
    // request enhancement immediately while a slow image is still loading.
    result = result.replace(/(<script\s+id="_R_">)([\s\S]*?)(<\/script>)/, (_m, open, boot, close) =>
      `${open}(()=>{let started=false;const start=()=>{if(started)return;started=true;${boot}};addEventListener("pointerdown",start,{once:true,capture:true});addEventListener("focusin",start,{once:true,capture:true});addEventListener("load",()=>requestAnimationFrame(()=>requestAnimationFrame(start)),{once:true});})();${close}`);
  }
  const palette = route === "/personal" ? "light" : "dark";
  result = result.replace(/(<html\b[^>]*class=")[^"]*(")/, `$1${palette === "dark" ? "dark" : ""}$2`)
    .replace(/(<html\b[^>]*data-theme=")[^"]*(")/, `$1${palette}$2`)
    .replace(/(<html\b[^>]*style=")[^"]*(")/, `$1color-scheme:${palette}$2`);
  return result;
}

async function renderRoute(route) {
  const response = await worker.fetch(
    new Request(`http://localhost${basePath}${route}`, { headers: { accept: "text/html" } }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );

  if (!response.ok) throw new Error(`Failed to render ${route}: ${response.status}`);
  let html = withExtendBlur(staticHtml(await response.text(), route), route);
  // Derive the approved Extend field from the original cleared path first.
  if (!native && route === "/projects/molekule-go") {
    html = html.replaceAll(relativeRoot(route)+moleculeCover.slice(1), moleculeCoverInline)
      .replace(/<div\b(?=[^>]*class="case-panel")[^>]*>/, tag=>tag.replace('<div ', '<div data-eb="done" '))
      .replace(/<img\b/, '<img data-eb-native=""');
    // Start lower panel requests only after the opening cover has had a paint
    // opportunity. Native lazy loading otherwise fetches large panels well
    // beyond the viewport while the critical cover is still being presented.
    let cover = true;
    html = html.replace(/<img\b(?=[^>]*class="[^"]*case-media)[^>]*>/g, tag => {
      if (cover) { cover = false; return tag; }
      const deferred = tag.replace(/\ssrcset="([^"]*)"/, ' data-critical-srcset="$1"').replace(/\ssrc="([^"]*)"/, ' data-critical-src="$1"');
      const fallback = tag.replace(/\sdata-eb-media=""/, '').replace(/style="([^"]*)"/, 'style="$1;position:relative;z-index:1;opacity:1"');
      return deferred + `<noscript>${fallback}</noscript>`;
    }).replace(/<div\b(?=[^>]*class="case-panel")[^>]*>/g, tag => tag.includes('data-eb="done"') ? tag : tag.replace('<div ', '<div data-eb="wait" '));
    html = html.replace(/<body\b[^>]*>/, '$&<noscript><style>img[data-critical-src]{display:none!important}noscript{display:contents}</style></noscript>');
    html = html.replace('</body>', `<script>(()=>{const restore=()=>{for(const image of document.querySelectorAll('img[data-critical-src]')){const set=image.getAttribute('data-critical-srcset');if(set)image.setAttribute('srcset',set);image.setAttribute('src',image.getAttribute('data-critical-src'));image.removeAttribute('data-critical-src');image.removeAttribute('data-critical-srcset');}};const start=()=>{const cover=document.querySelector('img[data-eb-native]');Promise.resolve(cover?.decode?.()).catch(()=>{}).then(()=>requestAnimationFrame(()=>requestAnimationFrame(restore)));};if(document.readyState!=='loading')start();else addEventListener('DOMContentLoaded',start,{once:true});})();</script></body>`);
  }
  const path = route === "/" ? join(output, "index.html") : join(output, route.slice(1), "index.html");
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, html);
  return html;
}

for (const route of routes) {
  const html = await renderRoute(route);
  if (native && /class="(?:nc-stage|hy)"/.test(html)) {
    const slug = route.split("/").at(-1);
    await cp(join(root, "preview", slug), join(output, "assets", slug, "native"), { recursive: true });
  }
}

// Render the real application 404 so recovery keeps the same header and type.
const missing = await worker.fetch(
  new Request(`http://localhost${basePath}/phase-b-intended-missing-page`, { headers: { accept: "text/html" } }),
  { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
  { waitUntil() {}, passThroughOnException() {} },
);
if (missing.status !== 404) throw new Error(`Expected a 404 response, got ${missing.status}`);
const missingHtml = staticHtml(await missing.text(), "/404")
  // A missing URL can be arbitrarily deep. Resolve its relative assets and Work
  // links from the configured site root, not from that unknown URL.
  .replace(/(href|src|poster)=(['"])\.\//gi, `$1=$2${(basePath || new URL(siteOrigin).pathname.replace(/\/?$/, "")) + "/"}`)
  .replace(/srcset=(["'])(.*?)\1/gi, (_match, quote, value) => `srcset=${quote}${value.replace(/(^|,\s*)\.\//g, `$1${(basePath || new URL(siteOrigin).pathname.replace(/\/?$/, "")) + "/"}`)}${quote}`)
  .replace(/<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi, "")
  .replace(/<meta\b(?=[^>]*\bproperty=["']og:url["'])[^>]*>/gi, "")
  .replace(/(<meta[^>]*(?:property="og:title"|name="twitter:title") content=")[^"]*/g, "$1Page not found")
  .replace(/<footer\b[^>]*class="[^"]*portfolio-privacy[^"]*"[^>]*>[\s\S]*?<\/footer>/gi, "")
  .replace(/<title>[^<]*<\/title>/, "<title>Page not found</title>")
  .replace(/(<meta[^>]*(?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g, "$1Page not found")
  .replace(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/gi, "")
  .replace("</head>", '<meta name="robots" content="noindex,nofollow"/></head>');
await writeFile(join(output, "404.html"), missingHtml);

// Redirect fallbacks reuse the real Compass 404 shell/components. Only their
// destination and explanatory copy change; no second handmade UI system.
for (const { route, target, relativeTarget } of redirects) {
  const path = join(output, route.slice(1), "index.html");
  const label = target === "/personal" || target === "/etc" ? "Practice" : target.endsWith("mode") ? "Folio" : "Niche";
  const html = missingHtml
    .replaceAll("Page not found", "Page moved")
    .replace(">404</p>", `>Continue to ${label}.</p>`)
    .replace(/(<div class="portfolio-actions">)([\s\S]*?)(<\/div>)/, (_match, open, actions, close) => open + actions.replace(/(<a\b[^>]*href=")[^"]*("[^>]*>)Work(<\/a>)/, `$1${relativeTarget}$2Continue to ${label}$3`) + close)
    .replace("</head>", `<link rel="canonical" href="${siteOrigin}${target}/"/><meta http-equiv="refresh" content="0;url=${relativeTarget}"></head>`)
    .replace("</body>", `<script>location.replace(new URL(${JSON.stringify(relativeTarget)},location.href).href)</script></body>`);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, html);
}

await writeFile(join(output, ".nojekyll"), "");
// Build record (not exported): which pages carry fields and any media whose field is missing.
await writeFile(join(root, "dist/extend-blur.json"), JSON.stringify(extendReport, null, 1));
if (!basePath) await writeFile(
  join(output, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...routes, ...standalone]
    .map((route) => `  <url><loc>${siteOrigin}${route === "/" ? "/" : route + "/"}</loc></url>`)
    .join("\n")}\n</urlset>\n`,
);
await writeFile(
  join(output, "robots.txt"),
  allowIndexing
    ? `User-agent: *\nAllow: /\nSitemap: ${siteOrigin}/sitemap.xml\n`
    : "User-agent: *\nDisallow: /\n",
);

const generatedHome = await readFile(join(output, "index.html"), "utf8");
async function secureTree(directory) {
  for (const entry of await readdir(directory, {withFileTypes:true})) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await secureTree(path);
    else if (entry.name.endsWith('.html')) {
      const html = await readFile(path, 'utf8');
      if (/data-draft-review-panel|In review \(draft only\)|Slow loading/.test(html)) throw Error('Draft controls in export');
      await writeFile(path, secureHtml(html));
    }
  }
}
await secureTree(output);
await writeFile(join(root, "dist/withheld-source-images.json"), JSON.stringify(await pruneSourceImages(output), null, 2));
if (generatedHome.includes("I want to see")) throw new Error("Legacy portfolio markup remains in export");

console.log(`Exported ${routes.length} live routes and ${redirects.length} legacy redirects to ${output}`);
