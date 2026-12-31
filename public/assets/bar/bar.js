// The note on the locked item and keyboard scrolling in the top bar, as in portfolio-runtime.js.
(() => {
  const header = document.querySelector(".portfolio-header");
  const action = header?.querySelector("[data-unavailable-toggle]");
  const note = document.getElementById("unavailable-status");
  if (!action || !note) return;
  let pinned = false, hovering = false;
  const disclose = open => { note.hidden = !open; action.setAttribute("aria-expanded", String(open)); };
  const close = () => { pinned = false; disclose(false); };
  action.addEventListener("pointerenter", event => { if (event.pointerType !== "touch") { hovering = true; disclose(true); } });
  action.addEventListener("pointerleave", () => { hovering = false; if (!pinned && document.activeElement !== action) disclose(false); });
  action.addEventListener("focus", () => { if (action.matches(":focus-visible")) disclose(true); });
  action.addEventListener("blur", close);
  action.addEventListener("click", event => { pinned = hovering && event.detail > 0 ? true : note.hidden; disclose(pinned); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") close(); });
  document.addEventListener("pointerdown", event => { if (event.target !== action && !note.contains(event.target)) close(); });
  header.addEventListener("focusin", event => {
    const bounds = header.getBoundingClientRect(), target = event.target.getBoundingClientRect();
    if (target.left < bounds.left + 6) header.scrollLeft += target.left - bounds.left - 6;
    else if (target.right > bounds.right - 6) header.scrollLeft += target.right - bounds.right + 6;
  });
})();
