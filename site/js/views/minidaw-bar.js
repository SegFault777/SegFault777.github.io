/* The MiniDAW page: the home bar and the MiniDAW bar are plain elements at the top (the page body does not scroll),
   and only the MiniDAW view below them scrolls, so its scrollbar starts under the MiniDAW bar. This script marks the
   section that the bar's links point to, and makes the links scroll that view. The URL hash is not changed, so the
   router stays on MiniDAW. */
(function () {
  var view = document.getElementById("minidaw");  /* the scrolling box */
  var sections = ["md-project", "md-inside", "md-build", "md-status", "md-get"].map(function (id) { return document.getElementById(id); });
  function markActive() {
    if (!view || view.offsetParent === null) return;
    var viewTop = view.getBoundingClientRect().top;
    var topLine = viewTop + 24;
    var atBottom = view.scrollTop + view.clientHeight >= view.scrollHeight - 4;
    var best = sections[0] ? sections[0].id : "";
    sections.forEach(function (sec) {
      if (!sec) return;
      var top = sec.getBoundingClientRect().top;
      if (top <= topLine || (atBottom && top < viewTop + view.clientHeight)) best = sec.id;
    });
    document.querySelectorAll("[data-md-jump]").forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-md-jump") === best); });
  }
  window.miniwinMdSync = markActive;  /* router.js calls this when MiniDAW opens */
  if (view) view.addEventListener("scroll", markActive, { passive: true });
  window.addEventListener("resize", markActive);
  window.addEventListener("load", markActive);
  markActive();
  document.querySelectorAll("[data-md-jump]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      var target = document.getElementById(a.getAttribute("data-md-jump"));
      if (!target || !view) return;
      e.preventDefault();
      var y = target.getBoundingClientRect().top - view.getBoundingClientRect().top + view.scrollTop;
      view.scrollTo({ top: y, behavior: "smooth" });
    });
  });
})();
