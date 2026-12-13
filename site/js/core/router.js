/* The URLs of the views: #miniwin, #themetest, #minidaw; Home is the bare address. The router maps links and URLs to
   views; the views themselves are switched by js/core/shell.js. */
(function () {
  var Site = window.Site;
  var links = document.querySelectorAll("[data-view]");

  /* URL tags: #miniwin, #themetest; Home is the bare address. fromRoute = the URL already says it, so nothing is pushed. */
  var VIEW_HASHES = ["miniwin", "themetest", "minidaw", "utility", "githubrandom", "githubinspector", "hexviewer", "baseconverter", "themeplayground", "minitranslator", "miniai"];
  function routeName() {
    var h = location.hash.replace(/^#/, "");
    return VIEW_HASHES.indexOf(h) >= 0 ? h : "home";
  }
  function setRoute(name) {
    var target = location.pathname + location.search + (name === "home" ? "" : "#" + name);
    if (target !== location.pathname + location.search + location.hash) history.pushState({ view: name }, "", target);
  }

  /* started once by main.js */
  function init() {
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        var name = a.getAttribute("data-view");
        if (!name) return;
        e.preventDefault();
        Site.shell.show(name);
        setRoute(name);
      });
    });
    /* Back / forward move between views; a typed or shared #miniwin link opens MiniWin directly. */
    window.addEventListener("popstate", function () { Site.shell.show(routeName(), true); });
    window.addEventListener("load", function () { Site.shell.show(routeName(), true); });
  }

  Site.router = { routeName: routeName, init: init };
})();
