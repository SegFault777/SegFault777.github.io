/* The page shell: the one module that decides what the home page shows. It switches the views (the list is in
   js/core/views.js), owns the settings window and the bars' height, and knows which box scrolls on the view on screen.
   The settings window stays open across views: over MiniWin it is drawn in the frame, over any other view in the
   settings layer, which starts under the header. There is no Home button: the Home link in the nav is the way back.
   Styles: css/shell.css. Other scripts call this module; they do not switch views themselves. */
(function () {
  var Site = (window.Site = window.Site || {});
  var S = Site.state, V = Site.views;
  var layer = document.getElementById("miniwinView");      /* MiniWin's frame; also the settings layer */
  var header = document.querySelector("body > header.top");
  var navLinks = document.querySelectorAll("nav.nav a[data-view]");

  function current() { return S.view; }

  /* the element that scrolls on the view on screen (null on MiniWin) */
  function scroller() {
    var id = V.byName(S.view).scroll;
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
    var overPage = !!S.settingsOpen && S.view !== "miniwin";   /* a boolean: toggle() with undefined would flip the class */
    layer.classList.toggle("settings-only", overPage);
    if (overPage) syncHeaderHeight();   /* measured now: the header may have changed height */
  }

  function show(name, fromRoute) {
    var view = V.byName(name);
    S.view = view.name;
    if (S.view === "minidaw" && window.miniwinMdSync) requestAnimationFrame(window.miniwinMdSync);
    layer.classList.toggle("open", S.view === "miniwin");
    /* the settings window, if open, goes back into the frame on MiniWin; on any other view the layer shows it */
    if (S.view === "miniwin") Site.bridge.send({ miniwin: "clearSettingsOnly" });
    syncSettings();
    if (S.settingsOpen && S.view !== "miniwin") Site.bridge.send({ miniwin: "openSettings", onlySettings: true });
    navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-view") === V.navOf(S.view)); });
    syncClasses();
    V.ensure(S.view);   /* a tool's script and texts load the first time its view opens */
  }

  /* the gear button */
  function openSettings() {
    S.settingsOpen = true;
    syncSettings();
    Site.bridge.send({ miniwin: "openSettings", onlySettings: S.view !== "miniwin" });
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
