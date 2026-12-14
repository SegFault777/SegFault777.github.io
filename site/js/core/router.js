/* The URLs of the views: #miniwin, #themetest, #minidaw and the others in js/core/views.js; Home is the bare address.
   The router maps links and URLs to views; the views themselves are switched by js/core/shell.js. */
(function () {
  var Site = window.Site;
  var links = document.querySelectorAll("[data-view]");

  function routeName() {
    var h = location.hash.replace(/^#/, "");
    return Site.views.isHash(h) ? h : "home";
  }

  /* the URL of a view; fromRoute = the URL already says it, so nothing is pushed */
  function setRoute(name) {
    var target = location.pathname + location.search + (name === "home" ? "" : "#" + name);
    if (target !== location.pathname + location.search + location.hash) history.pushState({ view: name }, "", target);
  }

  /* shows a view and gives it its URL: a link, or a key of the OldRetro screen */
  function go(name) {
    Site.shell.show(name);
    setRoute(name);
  }

  /* started once by main.js */
  function init() {
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        var name = a.getAttribute("data-view");
        if (!name) return;
        e.preventDefault();
        go(name);
      });
    });
    /* Back / forward move between views; a typed or shared #miniwin link opens MiniWin directly. */
    window.addEventListener("popstate", function () { Site.shell.show(routeName(), true); });
    /* the first view: at once if the page has loaded already (main.js starts after its texts load), else on load */
    var first = function () { Site.shell.show(routeName(), true); };
    if (document.readyState === "complete") first();
    else window.addEventListener("load", first);
  }

  Site.router = { routeName: routeName, go: go, init: init };
})();
