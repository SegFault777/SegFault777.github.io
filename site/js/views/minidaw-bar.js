/* The MiniDAW bar follows the page like MiniWin's header: once its place scrolls under the home bar it is pinned right below the home bar
   (position:fixed), and an empty spacer keeps the page from jumping. Sticky does not work here because the page body scrolls
   inside a box that never overflows, so the scroll-based pinning is done in script. */
(function () {
  var view = document.getElementById("minidaw");
  var homeBar = document.querySelector("header.top");
  var mdBar = document.querySelector("#minidaw .md-bar");
  var spacer = document.createElement("div");
  if (mdBar) mdBar.parentNode.insertBefore(spacer, mdBar);
  function syncBar() {
    if (!view || !mdBar || !homeBar || view.offsetParent === null) return;
    var top = homeBar.getBoundingClientRect().height;
    view.style.paddingTop = top + "px";  /* the view starts under the home bar, so its first row is never hidden */
    var flow = spacer.getBoundingClientRect();
    var vr = view.getBoundingClientRect();
    var h = mdBar.offsetHeight;
    var pinned = flow.top < top && vr.bottom > top + h;
    if (pinned) {
      spacer.style.height = h + "px";
      mdBar.classList.add("is-fixed");
      mdBar.style.top = top + "px";
      mdBar.style.left = "0px";
      mdBar.style.width = "100%";
    } else {
      spacer.style.height = "0px";
      mdBar.classList.remove("is-fixed");
      mdBar.style.top = mdBar.style.left = mdBar.style.width = "";
    }
  }
  var mdSections = ["md-project", "md-inside", "md-build", "md-status", "md-get"].map(function (id) { return document.getElementById(id); });
  /* The current section is the last one whose heading has reached the line under the two bars. At the very bottom of the page,
     the last section that has its heading on screen is taken, because the page cannot scroll any further. */
  function markActive() {
    var topLine = (homeBar ? homeBar.getBoundingClientRect().height : 0) + (mdBar ? mdBar.offsetHeight : 0) + 24;
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    var best = mdSections[0] ? mdSections[0].id : "";
    mdSections.forEach(function (sec) {
      if (!sec) return;
      var top = sec.getBoundingClientRect().top;
      if (top <= topLine || (atBottom && top < window.innerHeight)) best = sec.id;
    });
    document.querySelectorAll("[data-md-jump]").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-md-jump") === best); });
  }
  window.miniwinMdSync = function () { syncBar(); markActive(); };  /* show() calls this when MiniDAW opens */
  window.addEventListener("scroll", function () { syncBar(); markActive(); }, { passive: true });
  window.addEventListener("resize", syncBar);
  window.addEventListener("load", function () { syncBar(); markActive(); });
  if (homeBar && "ResizeObserver" in window) new ResizeObserver(syncBar).observe(homeBar);
  syncBar();
})();

  /* MiniDAW bar: jump to a section and mark it active. Uses scrolling only, so the URL hash is not changed and the router stays on MiniDAW. */
(function () {
  var links = document.querySelectorAll("[data-md-jump]");
  links.forEach(function (a) {
    a.addEventListener("click", function (e) {
      var target = document.getElementById(a.getAttribute("data-md-jump"));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
})();
