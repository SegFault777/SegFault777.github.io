/* The page shell: the one module that decides what the home page shows. It switches the views (Home, MiniWin, MiniDAW,
   Theme Test, Utility, GitHub Random Pages), owns the settings window and the bars' height, and knows which box scrolls on the view on screen.
   The settings window stays open across views: over MiniWin it is drawn in the frame, over any other view in the
   settings layer, which starts under the header. There is no Home button: the Home link in the nav is the way back.
   Styles: css/shell.css. Other scripts call this module; they do not switch views themselves. */
(function () {
  var Site = (window.Site = window.Site || {});
  var S = Site.state;
  var layer = document.getElementById("miniwinView");      /* MiniWin's frame; also the settings layer */
  var header = document.querySelector("body > header.top");
  var navLinks = document.querySelectorAll("nav.nav a[data-view]");
  /* the box that scrolls below the bars on each view (MiniWin scrolls inside its own frame, so it has none here) */
  var SCROLL_BOX = { home: "home", minidaw: "minidaw", themetest: "themeTest", utility: "utility", githubrandom: "githubRandom",
                     githubinspector: "githubInspector",
                     hexviewer: "hexViewer", baseconverter: "baseConverter",
                     themeplayground: "themePlayground", minitranslator: "miniTranslator", miniai: "miniAi" };

  function current() {
    return S.miniwinOpen ? "miniwin" : S.minidawOpen ? "minidaw" : S.themeTestOpen ? "themetest" :
           S.githubRandomOpen ? "githubrandom" : S.githubInspectorOpen ? "githubinspector" : S.hexViewerOpen ? "hexviewer" : S.baseConverterOpen ? "baseconverter" : S.themePlaygroundOpen ? "themeplayground" : S.miniTranslatorOpen ? "minitranslator" : S.miniAiOpen ? "miniai" : S.utilityOpen ? "utility" : "home";
  }

  /* the element that scrolls on the view on screen (null on MiniWin) */
  function scroller() {
    var id = SCROLL_BOX[current()];
    return id ? document.getElementById(id) : null;
  }

  /* the settings layer starts where the MiniWin frame starts: under the header */
  function syncHeaderHeight() {
    if (header) document.documentElement.style.setProperty("--site-header-h", header.getBoundingClientRect().bottom + "px");
  }

  function syncClasses() {
    Site.themeSync.applyBodyClasses({ html: document.documentElement.className, body: document.body.className });
  }

  /* the settings window: over MiniWin it is in the frame; over any other view the layer shows it */
  function syncSettings() {
    var overPage = !!S.settingsOpen && !S.miniwinOpen;   /* a boolean: toggle() with undefined would flip the class */
    layer.classList.toggle("settings-only", overPage);
    if (overPage) syncHeaderHeight();   /* measured now: the header may have changed height */
  }

  function show(name, fromRoute) {
    S.miniwinOpen = name === "miniwin";
    S.themeTestOpen = name === "themetest";
    S.minidawOpen = name === "minidaw";
    S.utilityOpen = name === "utility";
    S.githubRandomOpen = name === "githubrandom";
    S.githubInspectorOpen = name === "githubinspector";
    S.hexViewerOpen = name === "hexviewer";
    S.baseConverterOpen = name === "baseconverter";
    S.themePlaygroundOpen = name === "themeplayground";
    S.miniTranslatorOpen = name === "minitranslator";
    S.miniAiOpen = name === "miniai";
    if (S.minidawOpen && window.miniwinMdSync) requestAnimationFrame(window.miniwinMdSync);
    layer.classList.toggle("open", !!S.miniwinOpen);
    /* the settings window, if open, goes back into the frame on MiniWin; on any other view the layer shows it */
    if (S.miniwinOpen) Site.bridge.send({ miniwin: "clearSettingsOnly" });
    syncSettings();
    if (S.settingsOpen && !S.miniwinOpen) Site.bridge.send({ miniwin: "openSettings", onlySettings: true });
    var navName = name === "githubrandom" || name === "githubinspector" || name === "hexviewer" || name === "baseconverter" || name === "themeplayground" || name === "minitranslator" || name === "miniai" ? "utility" : name;   /* the utility pages belong to the Utility tab */
    navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-view") === navName); });
    syncClasses();
  }

  /* the gear button */
  function openSettings() {
    S.settingsOpen = true;
    syncSettings();
    Site.bridge.send({ miniwin: "openSettings", onlySettings: !S.miniwinOpen });
  }

  /* the frame reports its settings window (opened or closed, however it was opened) */
  function settingsOpened() {
    S.settingsOpen = true;
    syncSettings();
  }
  function settingsClosed() {
    S.settingsOpen = false;
    syncSettings();   /* the layer goes first, then MiniWin drops its settings-only mode: no frame of MiniWin shows */
    Site.bridge.send({ miniwin: "clearSettingsOnly" });
  }

  /* started once by main.js */
  function init() {
    document.body.classList.add("shell");
    syncHeaderHeight();
    window.addEventListener("resize", syncHeaderHeight);
    if (header && "ResizeObserver" in window) new ResizeObserver(syncHeaderHeight).observe(header);
  }

  Site.shell = { init: init, show: show, current: current, scroller: scroller, openSettings: openSettings,
                 settingsOpened: settingsOpened, settingsClosed: settingsClosed };
})();
