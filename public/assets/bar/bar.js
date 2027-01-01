// Keyboard scrolling in the top bar, as in portfolio-runtime.js.
(() => {
  const header = document.querySelector(".portfolio-header");
  if (!header) return;
  header.addEventListener("focusin", event => {
    const bounds = header.getBoundingClientRect(), target = event.target.getBoundingClientRect();
    if (target.left < bounds.left + 6) header.scrollLeft += target.left - bounds.left - 6;
    else if (target.right > bounds.right - 6) header.scrollLeft += target.right - bounds.right + 6;
  });
})();
