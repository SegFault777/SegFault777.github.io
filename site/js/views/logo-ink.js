/* Pick the black or white copy of the home logo so it stands out on the header's real background. */
(function () {
  var logo = document.querySelector("header a.logo.logo-mark");
  if (!logo) return;
  function lum(rgb) {
    var m = rgb.match(/[\d.]+/g); if (!m) return null;
    var a = m.length > 3 ? parseFloat(m[3]) : 1; if (a === 0) return null;
    return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
  }
  /* Keep the mark inside the bar: 26 px, or less when the look's bar is shorter (NeXTSTEP is 20 px). */
  function fit() {
    var bar = logo.closest("header") || logo.parentElement;
    var cs = getComputedStyle(bar);
    var avail = bar.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 4;
    logo.style.setProperty("--logo-h", Math.max(8, Math.min(26, Math.floor(avail))) + "px");
  }
  function pick() {
    fit();
    var el = logo.parentElement, L = null;
    while (el && L === null) { L = lum(getComputedStyle(el).backgroundColor); el = el.parentElement; }
    logo.setAttribute("data-ink", L !== null && L < 0.5 ? "white" : "black");
  }
  pick();
  window.addEventListener("load", pick);
  window.addEventListener("resize", pick);
  new MutationObserver(pick).observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style"] });
  if (document.body) new MutationObserver(pick).observe(document.body, { attributes: true, attributeFilter: ["class", "style"] });
})();
