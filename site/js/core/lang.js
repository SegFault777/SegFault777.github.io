/* Language of the home page. It follows the language chosen in MiniWin (same localStorage keys) and re-translates
   the header, the hero, the Theme Test and MiniDAW views (data-tt) and the OldRetro home screen. */
(function () {
  var Site = window.Site;
  var MAIN_I18N = Site.data.main;
  var MD_I18N = Site.data.minidaw;
  var navToggle = document.getElementById("navToggle");
  function mainLang() {
    var lang = "en";
    try {
      lang = localStorage.getItem("miniwin-language") || "en";
      if (lang === "ko" && localStorage.getItem("miniwin-kp-default") === "1") lang = "ko-kp";
    } catch (e) {}
    return MAIN_I18N[lang] ? lang : "en";
  }
  var homeLink = document.querySelector('header.top nav.nav a[data-view="home"]');
  function applyMainLang() {
    var d = MAIN_I18N[mainLang()];
    if (homeLink) homeLink.textContent = d.home;
    var intro = document.getElementById("heroIntro"), run = document.getElementById("heroRun");
    if (intro) intro.textContent = d.intro;
    if (navToggle) navToggle.setAttribute("aria-label", d.menu);
    var md = MD_I18N[mainLang()] || MD_I18N.en;   /* MiniDAW view strings; languages without them keep English */
    document.querySelectorAll("[data-tt]").forEach(function (el) {
      var key = el.getAttribute("data-tt");
      var v = d[key] != null ? d[key] : md[key];
      if (v != null) el.textContent = v;
    });
    document.querySelectorAll("[data-tt-ph]").forEach(function (el) {
      var key = el.getAttribute("data-tt-ph");
      var v = d[key] != null ? d[key] : md[key];
      if (v != null) el.setAttribute("placeholder", v);
    });
    if (run) run.textContent = d.run;
    Site.oldretroHome.discard();   /* rebuilt in the new language */
    Site.oldretroHome.sync();
    if (Site.minidawReveal) Site.minidawReveal.resplit();   /* translating rewrote the MiniDAW text */
    if (Site.baseConverter) Site.baseConverter.refresh();   /* its output is built in code: written again */
    if (Site.utilitySearch) Site.utilitySearch.refresh();   /* the no-match line */
    if (Site.themePlayground) Site.themePlayground.refresh();   /* its lists and notes are built in code */
    if (Site.miniTranslator) Site.miniTranslator.refresh();   /* its labels, list and messages are built in code */
    if (Site.miniAi) Site.miniAi.refresh();   /* its chat, settings and messages are built in code */
    document.documentElement.lang = mainLang() === "ko-kp" ? "ko" : mainLang();
  }

  /* Started once by main.js: another tab (or the MiniWin frame) changed the language. */
  function init() {
    window.addEventListener("storage", function (e) {
      if (e.key === "miniwin-language" || e.key === "miniwin-kp-default") applyMainLang();
    });
  }

  Site.i18n = { mainLang: mainLang, applyMainLang: applyMainLang, init: init };
})();
