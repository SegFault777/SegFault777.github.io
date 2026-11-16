/* MiniDAW view: the same entrance as MiniWin's page in the Modern looks. Blocks (hero, section heads, panels) fade and
   rise in as they scroll into view, and the text of the headings and paragraphs arrives one character at a time.
   Other looks, and "Reduce motion", show everything at once. Character splitting is shared with MiniWin
   (miniwin/js/ui/char-split.js); the timings live in miniwin/css/motion/15-17. */
(function () {
  var Site = window.Site;
  var root = document.getElementById("minidaw");
  var charSplit = window.MiniWin && window.MiniWin.charSplit;
  if (!root || !charSplit) return;

  var SELECTORS = [
    ".hero .tag", ".hero h1", ".hero p",
    "section .head .eyebrow", "section .head h2", "section .head p",
    "section .panel-head", "section .fact small",
    "section .card .badge", "section .card h3", "section .card p",
    "footer .foot > div"
  ];

  var items = Array.prototype.slice.call(root.querySelectorAll(".hero-grid > *, section .head, section .panel"));
  items.forEach(function (el, i) {
    el.classList.add("modern-reveal");
    if (i % 5) el.classList.add("delay-" + Math.min(i % 5, 5));
  });

  var observer = null;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-visible"); observer.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  }

  function isModern() { return document.body.classList.contains("modern-mode"); }
  function reduced() {
    return document.body.classList.contains("reduce-motion") ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* split the text of the Modern look, put it back together in the others */
  function prepare() {
    var modern = isModern();
    root.querySelectorAll(SELECTORS.join(",")).forEach(function (el) {
      if (modern) {
        charSplit.split(el);
      } else {
        charSplit.unwrap(el);
        el.classList.remove("char-stagger", "char-motion-parent");
      }
    });
    if (reduced()) {
      root.querySelectorAll(".char-stagger").forEach(function (el) { el.classList.add("char-motion-parent"); });
    }
  }

  /* called whenever the look or the language changed (the page copies MiniWin's classes, and translating rewrites the text) */
  var last = null;
  function refresh() {
    var modern = isModern(), reduce = reduced();
    var key = modern + "|" + reduce;
    prepare();
    if (key === last) return;       /* the look did not change: keep what is already revealed */
    last = key;
    items.forEach(function (el) {
      el.classList.remove("is-visible");
      if (!modern || reduce) el.classList.add("is-visible");
    });
    if (observer) {
      items.forEach(function (el) {
        if (modern && !reduce) observer.observe(el); else observer.unobserve(el);
      });
    }
  }

  /* After a translation the new text must be split again, and its blocks that were already revealed stay revealed. */
  Site.minidawReveal = { refresh: refresh, resplit: prepare };
})();
