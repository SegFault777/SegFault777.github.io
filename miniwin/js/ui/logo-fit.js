/* Fit the header logo to the bar of the current look (the bar height changes per look: System 6 is 21 px, Plastik 31 px, Aqua 53 px...).
   The bar is measured with the logo hidden, so the logo cannot push the bar taller and feed back into the measurement.
   Size: 2x (64 px) if the bar has room, else 1x (32 px), else the largest height that fits. Always 4:1 and never smoothed. */
(function () {
  var bar = document.querySelector("header.top");
  var img = document.querySelector(".logo-brand img");
  if (!bar || !img) return;
  function fit() {
    img.style.setProperty("display", "none", "important");
    var cs = getComputedStyle(bar);
    var avail = bar.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4;
    img.style.removeProperty("display");
    var h = avail >= 64 ? 64 : avail >= 32 ? 32 : Math.max(8, Math.floor(avail));
    img.style.setProperty("height", h + "px", "important");
    img.style.setProperty("width", (h * 4) + "px", "important");
  }
  fit();
  window.addEventListener("load", fit);
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(bar);
  window.addEventListener("resize", fit);
  window.miniwinFitLogo = fit; /* theme.js calls this after a look change */
})();
