/* Views of the home page and their URLs: #miniwin, #themetest, #minidaw; Home is the bare address.
   Handles the nav links, the Home button, back/forward and a typed or shared #hash. */
(function () {
  var Site = window.Site;
  var S = Site.state;
  var view = document.getElementById("miniwinView");
  var back = document.getElementById("backHome");
  var links = document.querySelectorAll("[data-view]");
  var navLinks = document.querySelectorAll("nav.nav a[data-view]");

  /* URL tags: #miniwin, #themetest; Home is the bare address. fromRoute = the URL already says it, so nothing is pushed. */
  var VIEW_HASHES = ["miniwin", "themetest", "minidaw"];
  function routeName() {
    var h = location.hash.replace(/^#/, "");
    return VIEW_HASHES.indexOf(h) >= 0 ? h : "home";
  }
  function setRoute(name) {
    var target = location.pathname + location.search + (name === "home" ? "" : "#" + name);
    if (target !== location.pathname + location.search + location.hash) history.pushState({ view: name }, "", target);
  }

  function show(name, fromRoute) {
    S.miniwinOpen = name === "miniwin";
    S.themeTestOpen = name === "themetest";
    S.minidawOpen = name === "minidaw";
    if (S.minidawOpen && window.miniwinMdSync) requestAnimationFrame(window.miniwinMdSync);
    /* entering MiniWin: if the settings were drawn over Home, MiniWin's own page must show again behind them */
    if (S.miniwinOpen) Site.bridge.send({ miniwin: "clearSettingsOnly" });
    view.classList.toggle("open", S.miniwinOpen);
    view.classList.remove("settings-only");
    back.style.display = (S.miniwinOpen || S.themeTestOpen || S.minidawOpen) ? "block" : "none";
    navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-view") === name); });
    Site.themeSync.applyBodyClasses({ html: document.documentElement.className, body: document.body.className });
    if (!fromRoute) setRoute(name);
  }

  /* Started once by main.js. */
  function init() {
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        var name = a.getAttribute("data-view");
        if (!name) return;
        e.preventDefault();
        show(name);
      });
    });
    back.addEventListener("click", function () { show("home"); });

    /* Back / forward move between views; a typed or shared #miniwin link opens MiniWin directly. */
    window.addEventListener("popstate", function () { show(routeName(), true); });
    window.addEventListener("load", function () { show(routeName(), true); });
  }

  Site.router = { show: show, routeName: routeName, init: init };
})();
