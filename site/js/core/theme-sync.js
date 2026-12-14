/* Mirrors MiniWin's look onto the home page: the html/body theme classes are copied from the frame, plus the view
   class of the view on screen (from js/core/views.js), and the phone menu icon takes the colour of the current look's
   menu links. */
(function () {
  var Site = window.Site;
  var S = Site.state;
  var navToggle = document.getElementById("navToggle");

  /* the classes copied from MiniWin, without the ones this page sets itself */
  function keepClasses(cls) {
    var own = Site.views.openClasses();
    return (cls || "").split(/\s+/).filter(function (c) {
      return c && c !== "ms-settings-only" && c !== "in-frame" && c !== "shell" && own.indexOf(c) < 0;
    }).join(" ");
  }

  function applyBodyClasses(state) {
    document.documentElement.className = keepClasses(state.html);
    var view = Site.views.bodyClass(S.view);
    document.body.className = (keepClasses(state.body) + (view ? " " + view : "") + " shell").replace(/\s+/g, " ").trim();
    Site.oldretroHome.sync();
    if (Site.minidawReveal) Site.minidawReveal.refresh();
    syncToggleColor();
  }

  /* the menu icon uses the same colour as the menu links of the current theme */
  function syncToggleColor() {
    var a = document.querySelector("#mainNav a");
    if (a && navToggle) navToggle.style.color = getComputedStyle(a).color;
  }

  Site.themeSync = { applyBodyClasses: applyBodyClasses, syncToggleColor: syncToggleColor };
})();
