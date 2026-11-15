/* Phone menu: the nav links drop down from the bar (☰). It closes after a choice, on an outside tap, or with Escape. */
(function () {
  var Site = window.Site;
  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");

  function setNav(open) {
    Site.themeSync.syncToggleColor();
    mainNav.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      var bg = getComputedStyle(document.querySelector("header.top")).backgroundColor;
      if (!bg || /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) bg = getComputedStyle(document.body).backgroundColor || "#ffffff";
      mainNav.style.background = bg;
    } else {
      mainNav.style.background = "";
    }
  }

  /* Started once by main.js. */
  function init() {
    navToggle.addEventListener("click", function (e) { e.stopPropagation(); setNav(!mainNav.classList.contains("open")); });
    mainNav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });
    document.addEventListener("click", function (e) { if (!mainNav.contains(e.target) && e.target !== navToggle) setNav(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setNav(false); });
    window.matchMedia("(min-width:701px)").addEventListener("change", function () { setNav(false); });
  }

  Site.mobileNav = { init: init };
})();
