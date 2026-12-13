/* Mirrors MiniWin's look onto the home page: the html/body theme classes are copied from the frame, plus the view
   classes of this page, and the phone menu icon takes the colour of the current look's menu links. */
(function () {
  var Site = window.Site;
  var S = Site.state;
  var navToggle = document.getElementById("navToggle");

  function keepClasses(cls) {
    return (cls || "").split(/\s+/).filter(function (c) { return c && c !== "ms-settings-only" && c !== "miniwin-open" && c !== "themetest-open" && c !== "minidaw-open" && c !== "utility-open" && c !== "githubrandom-open" && c !== "githubinspector-open" && c !== "hexviewer-open" && c !== "baseconverter-open" && c !== "themeplayground-open" && c !== "minitranslator-open" && c !== "miniai-open" && c !== "in-frame" && c !== "shell"; }).join(" ");
  }

  function applyBodyClasses(state) {
    document.documentElement.className = keepClasses(state.html);
    document.body.className = (keepClasses(state.body) + (S.miniwinOpen ? " miniwin-open" : "") + (S.themeTestOpen ? " themetest-open" : "") + (S.minidawOpen ? " minidaw-open" : "") + (S.utilityOpen ? " utility-open" : "") + (S.githubRandomOpen ? " githubrandom-open" : "") + (S.githubInspectorOpen ? " githubinspector-open" : "") + (S.hexViewerOpen ? " hexviewer-open" : "") + (S.baseConverterOpen ? " baseconverter-open" : "") + (S.themePlaygroundOpen ? " themeplayground-open" : "") + (S.miniTranslatorOpen ? " minitranslator-open" : "") + (S.miniAiOpen ? " miniai-open" : "") + " shell").replace(/\s+/g, " ").trim();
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
