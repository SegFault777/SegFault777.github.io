/* Language of the home page. It follows the language chosen in MiniWin (same localStorage keys). The texts are loaded
   per language: js/data/i18n/<lang>.js (the page, the MiniDAW view and the Utility page) at start-up, and
   <lang>-tools.js (the Utility tools' labels and messages) when a tool first opens. A text a language lacks falls back
   to English, as before. */
(function () {
  var Site = window.Site;
  var LANGS = ["en", "ko", "ko-kp", "es", "zh-CN", "zh-TW", "ja", "fr", "de", "pt-BR", "it", "ru", "vi", "id", "pl", "tr",
               "nl", "sv", "uk", "ar", "hi"];
  var navToggle = document.getElementById("navToggle");
  var homeLink = document.querySelector('header.top nav.nav a[data-view="home"]');
  var requested = {};   /* "lang/group" -> promise, so each file is asked for once */

  function mainLang() {
    var lang = "en";
    try {
      lang = localStorage.getItem("miniwin-language") || "en";
      if (lang === "ko" && localStorage.getItem("miniwin-kp-default") === "1") lang = "ko-kp";
    } catch (e) {}
    return LANGS.indexOf(lang) >= 0 ? lang : "en";
  }

  /* the languages a text is looked up in, in order: the chosen one, Korean for ko-kp, then English */
  function chain() {
    var lang = mainLang(), list = [lang];
    if (lang === "ko-kp") list.push("ko");
    if (list.indexOf("en") < 0) list.push("en");
    return list;
  }

  /* loads the texts of the given languages; groups: "home" and/or "tools" */
  function load(langs, groups) {
    var jobs = [];
    (groups || ["home"]).forEach(function (group) {
      langs.forEach(function (lang) {
        var key = lang + "/" + group;
        if (!requested[key]) {
          var file = "site/js/data/i18n/" + lang + (group === "tools" ? "-tools" : "") + ".js";
          requested[key] = Site.loader.script(file).catch(function (e) { delete requested[key]; throw e; });
        }
        jobs.push(requested[key]);
      });
    });
    return Promise.all(jobs).then(function () {});
  }

  function dict(lang) { return (Site.data.main || {})[lang || mainLang()] || {}; }
  function mdDict(lang) {
    var md = Site.data.minidaw || {};
    return md[lang || mainLang()] || md.en || {};   /* MiniDAW strings; a language without them keeps English */
  }

  /* writes the data-tt / data-tt-ph texts under root; a key the loaded texts lack is left as it is */
  function translate(root) {
    if (!root) return;
    var lang = mainLang(), d = dict(lang), md = mdDict(lang);
    root.querySelectorAll("[data-tt]").forEach(function (el) {
      var key = el.getAttribute("data-tt");
      var v = d[key] != null ? d[key] : md[key];
      if (v != null) el.textContent = v;
    });
    root.querySelectorAll("[data-tt-ph]").forEach(function (el) {
      var key = el.getAttribute("data-tt-ph");
      var v = d[key] != null ? d[key] : md[key];
      if (v != null) el.setAttribute("placeholder", v);
    });
  }

  /* translates the page in the language now loaded */
  function apply() {
    var lang = mainLang(), d = dict(lang);
    var intro = document.getElementById("heroIntro"), run = document.getElementById("heroRun");
    if (homeLink && d.home != null) homeLink.textContent = d.home;
    if (intro && d.intro != null) intro.textContent = d.intro;
    if (navToggle && d.menu != null) navToggle.setAttribute("aria-label", d.menu);
    if (run && d.run != null) run.textContent = d.run;
    translate(document);
    Site.oldretroHome.discard();   /* rebuilt in the new language */
    Site.oldretroHome.sync();
    if (Site.minidawReveal) Site.minidawReveal.resplit();   /* translating rewrote the MiniDAW text */
    if (Site.baseConverter) Site.baseConverter.refresh();   /* its output is built in code: written again */
    if (Site.utilitySearch) Site.utilitySearch.refresh();   /* the no-match line */
    if (Site.themePlayground) Site.themePlayground.refresh();   /* its lists and notes are built in code */
    if (Site.miniTranslator) Site.miniTranslator.refresh();   /* its labels, list and messages are built in code */
    if (Site.miniAi) Site.miniAi.refresh();   /* its chat, settings and messages are built in code */
    document.documentElement.lang = lang === "ko-kp" ? "ko" : lang;
  }

  /* the home texts always; the tools' texts too once a tool has been opened (they are on the page then) */
  function applyMainLang() {
    var groups = Site.views.anyTool() ? ["home", "tools"] : ["home"];
    return load(chain(), groups).then(apply, apply);
  }

  /* Started once by main.js: another tab (or the MiniWin frame) changed the language. */
  function init() {
    window.addEventListener("storage", function (e) {
      if (e.key === "miniwin-language" || e.key === "miniwin-kp-default") applyMainLang();
    });
  }

  Site.i18n = {
    LANGS: LANGS, mainLang: mainLang, chain: chain, load: load, dict: dict, translate: translate,
    loaded: function () { return !!(Site.data.main || {})[mainLang()]; },
    applyMainLang: applyMainLang, init: init
  };
})();
