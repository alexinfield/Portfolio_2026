// Opens the locked page. Everything it shows arrives encrypted (AES-GCM) and is unlocked in this browser
// with a key made from the password. The key, never the password, is kept until the tab closes.
const form = document.querySelector(".lock"), field = form.querySelector("input"), button = form.querySelector("button"), error = document.getElementById("lock-error");
const main = document.getElementById("main-content"), root = document.documentElement;
const { salt, rounds, file } = form.dataset, KEPT = "portfolio:open", PLACE = "portfolio:open-at";
const bytes = text => Uint8Array.from(atob(text), letter => letter.charCodeAt(0));
const store = { get: name => { try { return sessionStorage.getItem(name); } catch { return null; } }, set: (name, value) => { try { if (value === null) sessionStorage.removeItem(name); else sessionStorage.setItem(name, value); } catch { /* stays open until a reload */ } } };

async function keyBytes(word) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(word.normalize("NFKC").trim()), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(salt), iterations: Number(rounds) }, base, 256));
}
const toKey = raw => crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
const load = async (name, again = 1) => {
  try { const answer = await fetch(new URL(`${name}.bin`, import.meta.url)); if (!answer.ok) throw Error("load"); return await answer.arrayBuffer(); }
  catch { if (again) return load(name, 0); throw Error("load"); }
};
// First 12 bytes are the nonce; the file's own name is bound to it, so files can't be swapped.
const unlock = async (key, name, data) => crypto.subtle.decrypt({ name: "AES-GCM", iv: data.slice(0, 12), additionalData: new TextEncoder().encode(name) }, key, data.slice(12));

function style(text) { const sheet = document.createElement("style"); sheet.textContent = text; document.head.append(sheet); }
const sheet = href => new Promise(done => {
  const link = document.createElement("link"); link.rel = "stylesheet"; link.href = href; link.onload = link.onerror = done; document.head.prepend(link);
});

async function show(key, page) {
  await sheet(new URL(page.slideshowCss, import.meta.url).href);
  style(page.css);
  main.innerHTML = page.html;
  delete root.dataset.open;
  // Until its pictures are ready, each slideshow shows its first slide at full size in the same place.
  const small = matchMedia("(max-width:700px)").matches, shows = [];
  for (const host of main.querySelectorAll(".article-slideshow")) {
    const first = host.cloneNode(true), pictures = [...host.querySelectorAll("img")];
    first.querySelectorAll("figure ~ figure").forEach(figure => figure.remove());
    for (const name of ["role", "aria-label", "tabindex"]) first.removeAttribute(name);
    host.hidden = true; host.before(first); shows.push({ host, first, pictures });
  }
  history.scrollRestoration = "manual";
  addEventListener("pagehide", () => store.set(PLACE, String(Math.round(scrollY))));
  const kind = performance.getEntriesByType("navigation")[0]?.type, place = Number(store.get(PLACE));
  if (place && (kind === "reload" || kind === "back_forward")) scrollTo(0, place);

  const picture = async image => {
    const entry = page.pictures[image.dataset.picture], name = small ? entry.small : entry.full;
    image.src = URL.createObjectURL(new Blob([await unlock(key, name, await load(name))], { type: entry.type }));
    await image.decode().catch(() => {});
  };
  const waiting = [...shows.map(({ pictures, first }) => () => picture(pictures[0]).then(() => { first.querySelector("img").src = pictures[0].src; })),
    ...shows.flatMap(({ pictures }) => pictures.slice(1).map(image => () => picture(image)))];
  const jobs = waiting.map(run => { let go; const done = new Promise(ready => { go = ready; }); return { run: () => run().catch(() => {}).finally(go), done }; });
  let rest = shows.length;
  shows.forEach(({ host, first, pictures }, index) => {
    const mine = pictures.slice(1).map(() => jobs[rest++].done);
    Promise.all([jobs[index].done, ...mine]).then(() => { host.hidden = false; first.remove(); });
  });
  const queue = [...jobs]; for (let line = 0; line < 4; line++) (async () => { while (queue.length) await queue.shift().run(); })();
  import(new URL(page.slideshow, import.meta.url).href);
}

const open = async raw => {
  const key = await toKey(raw), data = await load(file); let page;
  try { page = JSON.parse(new TextDecoder().decode(await unlock(key, file, data))); } catch { throw Error("word"); }
  return [key, page];
};
const say = text => { error.textContent = text; field.setAttribute("aria-invalid", String(!!text)); };
let busy = false;
const wait = on => { busy = on; button.setAttribute("aria-disabled", String(on)); button.textContent = on ? "Opening" : "Open"; };
const LOST = "That didn’t load. Check your connection and try again.";

form.addEventListener("submit", async event => {
  event.preventDefault(); if (busy) return;
  if (!field.value.trim()) { say("Enter the password."); field.focus(); return; }
  say(""); wait(true);
  try {
    const raw = await keyBytes(field.value), [key, page] = await open(raw);
    store.set(KEPT, `${salt} ${btoa(String.fromCharCode(...raw))}`); store.set(PLACE, null); field.value = "";
    await show(key, page); scrollTo(0, 0); main.focus({ preventScroll: true });
  } catch (reason) {
    wait(false); say(reason.message === "word" ? "That password isn’t right. Try again." : LOST); field.focus(); field.select();
  }
});
field.addEventListener("input", () => { if (error.textContent) say(""); });

const [keptSalt, keptKey] = (store.get(KEPT) ?? "").split(" ");
if (keptKey && keptSalt === salt) {
  try { await show(...await open(bytes(keptKey))); }
  catch (reason) { delete root.dataset.open; if (reason.message === "word") store.set(KEPT, null); else say(LOST); }
} else {
  store.set(KEPT, null); delete root.dataset.open;
  if (matchMedia("(pointer:fine)").matches) field.focus();
}
