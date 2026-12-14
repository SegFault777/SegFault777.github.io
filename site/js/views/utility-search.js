/* Utility view: the search box above the tool cards. A card matches when every word typed is found in the text it shows
   in the current language or in its keywords (data-keywords on the card, in English and Korean). A card that does not
   match is hidden (class ut-hidden). Escape clears the box. A line says so when no card matches.
   Texts: site/js/data/i18n (<lang>.js and <lang>-tools.js) (the utSearchLabel, utSearchPh and utNone keys). */
(function () {
  var Site = window.Site;
  var input = null, empty = null, cards = [];

  /* a text of this view in the current language */
  function t(key, vars) {
    var lang = Site.i18n.mainLang();
    var chain = [lang, lang === "ko-kp" ? "ko" : null, "en"];
    var text = null;
    for (var i = 0; i < chain.length && text == null; i++) {
      var d = chain[i] && Site.data.main[chain[i]];
      if (d && d[key] != null) text = d[key];
    }
    if (text == null) text = key;
    if (vars) for (var k in vars) text = text.split("{" + k + "}").join(vars[k]);
    return text;
  }

  function filter() {
    var typed = input.value.trim();
    var words = typed.toLowerCase().split(/\s+/).filter(Boolean);
    var shown = 0;
    cards.forEach(function (card) {
      var haystack = (card.textContent + " " + (card.getAttribute("data-keywords") || "")).toLowerCase();
      var match = words.every(function (w) { return haystack.indexOf(w) !== -1; });
      card.classList.toggle("ut-hidden", !match);
      if (match) shown++;
    });
    empty.textContent = shown ? "" : t("utNone", { q: typed });
    empty.hidden = shown > 0;
  }

  /* started once by main.js */
  function init() {
    input = document.getElementById("utSearch");
    if (!input) return;
    empty = document.getElementById("utEmpty");
    cards = Array.prototype.slice.call(document.querySelectorAll("#utility .ut-card"));
    input.addEventListener("input", filter);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && input.value) {
        e.preventDefault();
        input.value = "";
        filter();
      }
    });
  }

  /* a language change: the no-match line is written again in the new language */
  function refresh() {
    if (input) filter();
  }

  Site.utilitySearch = { init: init, refresh: refresh };
})();
