/* Utility view: Mini Translator. A small translator: pick the languages (or let the writing system of the text decide),
   type, and the translation follows after a short pause. Swap, copy, history and saved translations are here too.
   - The translation comes from MyMemory (api.mymemory.translated.net): free, no key, at most 500 bytes a request and
     about 5,000 characters a day per address. Longer texts are sent in pieces, one after another.
   - The text is sent to that service. History and saved translations are kept in this browser only (localStorage).
   - Language detection looks at the writing system only: Hangul, kana, Han, Cyrillic, else English. Latin-script
     languages other than English are taken as English.
   Texts: site/js/data/i18n (<lang>.js and <lang>-tools.js) (the mt* keys). A language without them falls back to Korean, then English. */
(function () {
  var Site = window.Site;
  var API = "https://api.mymemory.translated.net/get";
  var MAX_INPUT = 1000;             /* characters the box takes */
  var PIECE_BYTES = 400;            /* the service takes 500 bytes a request; a piece stays well under that */
  var DEBOUNCE_MS = 700;            /* the pause in typing before a request */
  var TIMEOUT_MS = 15000;
  var HISTORY_KEY = "mini-translator-history", SAVED_KEY = "mini-translator-saved";
  var HISTORY_MAX = 30, SAVED_MAX = 100;
  var AUTO = "auto";
  var LANG_KEY = { en: "mtLangEn", ko: "mtLangKo", ja: "mtLangJa", "zh-CN": "mtLangZh", es: "mtLangEs", fr: "mtLangFr", de: "mtLangDe", ru: "mtLangRu" };
  var LANGS = ["en", "ko", "ja", "zh-CN", "es", "fr", "de", "ru"];
  var SOURCE_TABS = [AUTO, "en", "ko", "ja"];
  var TARGET_TABS = ["ko", "en", "ja"];

  var $ = function (id) { return document.getElementById(id); };
  var els = {};
  var state = {
    src: "en", dst: "ko",       /* the chosen languages (src may be AUTO) */
    input: "",                  /* the text in the box */
    output: "",                 /* the translation on screen */
    done: null,                 /* the last finished translation: { text, out, from, to, at } */
    status: null,               /* the message line: { key, vars, error } */
    list: null,                 /* the open list: "history", "saved" or null */
    seq: 0,                     /* numbers the requests, so an old answer does not overwrite a new one */
    timer: null
  };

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

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function langName(code) { return t(LANG_KEY[code] || "mtLangEn"); }

  /* ---- storage (this browser only) ---- */

  function readList(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }

  function writeList(key, list) {
    try { localStorage.setItem(key, JSON.stringify(list)); } catch (e) {}
  }

  /* ---- the text, in pieces the service takes ---- */

  function bytesOf(s) {
    return typeof TextEncoder === "function" ? new TextEncoder().encode(s).length : unescape(encodeURIComponent(s)).length;
  }

  /* one paragraph (no line breaks) as chunks of at most PIECE_BYTES: whole words, and a word too long for one piece
     (a Japanese or Chinese text has no spaces) is cut between characters */
  function chunksOf(para) {
    var out = [];
    var cur = "";
    (para.match(/\S+\s*/g) || []).forEach(function (word) {
      if (bytesOf(word) > PIECE_BYTES) {
        if (cur) { out.push(cur); cur = ""; }
        var piece = "";
        Array.from(word).forEach(function (ch) {
          if (bytesOf(piece + ch) > PIECE_BYTES) { out.push(piece); piece = ""; }
          piece += ch;
        });
        cur = piece;
        return;
      }
      if (bytesOf(cur + word) > PIECE_BYTES) { out.push(cur); cur = ""; }
      cur += word;
    });
    if (cur) out.push(cur);
    return out.map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /* the text, paragraph by paragraph; the line breaks are kept when the translations come back */
  function plan(text) {
    return text.split("\n").map(chunksOf);
  }

  /* the writing system of the text decides the source language when the source is "detect" */
  function detect(text) {
    if (/[\u3040-\u30ff]/.test(text)) return "ja";
    if (/[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/.test(text)) return "ko";
    if (/[\u4e00-\u9fff]/.test(text)) return "zh-CN";
    if (/[\u0400-\u04ff]/.test(text)) return "ru";
    return "en";
  }

  /* ---- the service ---- */

  function failure(kind) {
    var err = new Error(kind);
    err.kind = kind;
    return err;
  }

  /* one piece: resolves with its translation; rejects with an error of kind "quota" or "fail", or a network error */
  function requestOne(chunk, from, to) {
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT_MS) : null;
    var url = API + "?q=" + encodeURIComponent(chunk) + "&langpair=" + encodeURIComponent(from + "|" + to);
    return fetch(url, ctl ? { signal: ctl.signal } : {})
      .then(function (r) {
        if (!r.ok) throw failure(r.status === 429 ? "quota" : "fail");
        return r.json();
      })
      .then(function (data) {
        var text = String((data && data.responseData && data.responseData.translatedText) || "");
        var status = Number(data && data.responseStatus);
        if ((data && data.quotaFinished) || /MYMEMORY WARNING/i.test(text)) throw failure("quota");
        if (status && status !== 200) throw failure("fail");
        return text;
      })
      .then(function (text) { clearTimeout(timer); return text; }, function (err) { clearTimeout(timer); throw err; });
  }

  /* all pieces, one after another; the paragraphs are joined again with their line breaks */
  function translatePlan(paras, from, to) {
    var results = [];
    var jobs = [];
    paras.forEach(function (chunks) { chunks.forEach(function (c) { jobs.push(c); }); });
    return jobs.reduce(function (p, chunk) {
      return p.then(function () {
        return requestOne(chunk, from, to).then(function (txt) { results.push(txt.trim()); });
      });
    }, Promise.resolve()).then(function () {
      var k = 0;
      return paras.map(function (chunks) {
        return chunks.map(function () { return results[k++]; }).join(" ");
      }).join("\n");
    });
  }

  function messageFor(err) {
    if (err && err.kind === "quota") return "mtQuota";
    if (err && err.kind === "fail") return "mtFail";
    return "mtNetError";   /* no answer at all: the network, or the time ran out */
  }

  /* ---- translating ---- */

  function translateNow() {
    clearTimeout(state.timer);
    var seq = ++state.seq;
    var text = state.input.trim();
    if (!text) {
      state.output = "";
      state.done = null;
      setStatus(null);
      render();
      return;
    }
    if (state.input.length > MAX_INPUT) {
      state.output = "";        /* the old translation is of an old text: it goes */
      state.done = null;
      setStatus("mtTooLong", null, true);
      render();
      return;
    }
    var from = state.src === AUTO ? detect(text) : state.src;
    var to = state.dst;
    if (from === to) {
      if (state.src !== AUTO) {
        state.output = text;   /* the same language: the text as it is */
        state.done = null;
        setStatus("mtSameLang");
        render();
        return;
      }
      to = from === "en" ? "ko" : "en";   /* detected the target language itself: translate back to the other one */
    }
    setStatus("mtLoading");
    render();
    translatePlan(plan(text), from, to).then(function (out) {
      if (seq !== state.seq) return;
      state.output = out;
      state.done = { text: text, out: out, from: from, to: to, at: Date.now() };
      setStatus(null);
      remember(state.done);
      render();
    }, function (err) {
      if (seq !== state.seq) return;
      state.output = "";
      state.done = null;
      setStatus(messageFor(err), null, true);
      render();
    });
  }

  function onInput() {
    state.input = els.input.value;
    clearTimeout(state.timer);
    state.timer = setTimeout(translateNow, DEBOUNCE_MS);
    renderCount();
  }

  function clearAll() {
    state.input = "";
    els.input.value = "";
    state.output = "";
    state.done = null;
    setStatus(null);
    render();
    els.input.focus();
  }

  /* the two languages: a swap puts the translation into the box and translates it back */
  function swap() {
    var newSrc = state.dst;
    var newDst = state.src === AUTO ? (state.done ? state.done.from : "en") : state.src;
    if (state.output) {
      state.input = state.output;
      els.input.value = state.output;
    }
    state.src = newSrc;
    state.dst = newDst;
    render();
    if (state.input.trim()) translateNow();
    else { state.output = ""; state.done = null; render(); }
  }

  function pickSource(code) {
    state.src = code;
    render();
    if (state.input.trim()) translateNow();
  }

  function pickTarget(code) {
    state.dst = code;
    render();
    if (state.input.trim()) translateNow();
  }

  /* ---- history and saved translations ---- */

  function sameEntry(a, b) {
    return a.text === b.text && a.from === b.from && a.to === b.to;
  }

  /* every finished translation goes into the history, the newest first, one copy of each */
  function remember(done) {
    var list = readList(HISTORY_KEY).filter(function (e) { return !sameEntry(e, done); });
    list.unshift({ text: done.text, out: done.out, from: done.from, to: done.to, at: done.at });
    writeList(HISTORY_KEY, list.slice(0, HISTORY_MAX));
  }

  function isSaved() {
    if (!state.done) return false;
    return readList(SAVED_KEY).some(function (e) { return sameEntry(e, state.done); });
  }

  function toggleSave() {
    if (!state.done) return;
    var list = readList(SAVED_KEY);
    var at = list.findIndex(function (e) { return sameEntry(e, state.done); });
    if (at >= 0) list.splice(at, 1);
    else list.unshift({ text: state.done.text, out: state.done.out, from: state.done.from, to: state.done.to, at: state.done.at });
    writeList(SAVED_KEY, list.slice(0, SAVED_MAX));
    render();
  }

  /* an entry from a list is shown again, with its stored translation: no request */
  function load(entry) {
    state.input = entry.text;
    els.input.value = entry.text;
    state.src = entry.from;
    state.dst = entry.to;
    state.output = entry.out;
    state.done = { text: entry.text, out: entry.out, from: entry.from, to: entry.to, at: entry.at };
    state.list = null;
    setStatus(null);
    renderCount();
    render();
  }

  function removeEntry(key, index) {
    var list = readList(key);
    list.splice(index, 1);
    writeList(key, list);
    render();
  }

  function toggleList(name) {
    state.list = state.list === name ? null : name;
    render();
  }

  function copyOut() {
    if (!state.output) return;
    var ok = function () { setStatus("mtCopied"); render(); };
    var fail = function () { setStatus("mtCopyFail", null, true); render(); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(state.output).then(ok, fail);
      return;
    }
    var ta = document.createElement("textarea");
    ta.value = state.output;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    var copied = false;
    try { copied = document.execCommand("copy"); } catch (e) {}
    ta.parentNode.removeChild(ta);
    if (copied) ok(); else fail();
  }

  /* ---- drawing ---- */

  function setStatus(key, vars, error) {
    state.status = key ? { key: key, vars: vars || null, error: !!error } : null;
  }

  /* the language tabs of one side: the common ones as tabs, the rest in a menu after them */
  function drawTabs(holder, codes, current, onPick) {
    holder.textContent = "";
    codes.forEach(function (code) {
      var on = current === code;
      var b = el("button", "mt-tab" + (on ? " is-on" : ""), code === AUTO ? t("mtAuto") : langName(code));
      b.type = "button";
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.addEventListener("click", function () { onPick(code); });
      holder.appendChild(b);
    });
    var sel = document.createElement("select");
    sel.className = "mt-more";
    sel.appendChild(new Option(t("mtMore"), ""));
    LANGS.forEach(function (code) {
      if (codes.indexOf(code) < 0) sel.appendChild(new Option(langName(code), code));
    });
    sel.value = codes.indexOf(current) >= 0 ? "" : current;
    sel.addEventListener("change", function () { if (sel.value) onPick(sel.value); });
    holder.appendChild(sel);
  }

  function renderTabs() {
    drawTabs(els.src, SOURCE_TABS, state.src, pickSource);
    drawTabs(els.dst, TARGET_TABS, state.dst, pickTarget);
  }

  function renderOut() {
    els.out.textContent = state.output;
    els.out.setAttribute("data-ph", t("mtOutPh"));
    els.copy.disabled = !state.output;
    var saved = isSaved();
    els.star.disabled = !state.done;
    els.star.classList.toggle("is-on", saved);
    els.star.textContent = (saved ? "★ " : "☆ ") + t(saved ? "mtUnsave" : "mtSave");
  }

  function renderCount() {
    var over = state.input.length > MAX_INPUT;
    els.count.textContent = t("mtCount", { n: state.input.length, max: MAX_INPUT });
    els.count.classList.toggle("mt-over", over);
  }

  function renderRoute() {
    els.route.textContent = state.src === AUTO && state.done
      ? t("mtDetected", { from: langName(state.done.from), to: langName(state.done.to) }) : "";
  }

  function renderMsg() {
    var s = state.status;
    els.msg.textContent = s ? t(s.key, s.vars) : "";
    els.msg.classList.toggle("mt-error", !!(s && s.error));
  }

  function renderActions() {
    els.histBtn.setAttribute("aria-expanded", state.list === "history" ? "true" : "false");
    els.savedBtn.setAttribute("aria-expanded", state.list === "saved" ? "true" : "false");
    els.histBtn.classList.toggle("is-on", state.list === "history");
    els.savedBtn.classList.toggle("is-on", state.list === "saved");
  }

  /* the history or the saved list: each entry shows the text, its translation and the languages; a click shows it again */
  function renderList() {
    els.list.textContent = "";
    if (!state.list) { els.list.hidden = true; return; }
    var key = state.list === "history" ? HISTORY_KEY : SAVED_KEY;
    var entries = readList(key);
    els.list.hidden = false;
    els.list.appendChild(el("h3", "mt-list-title", t(state.list === "history" ? "mtHistory" : "mtSaved")));
    if (!entries.length) {
      els.list.appendChild(el("p", "gr-note", t(state.list === "history" ? "mtEmptyHistory" : "mtEmptySaved")));
      return;
    }
    var ul = el("ul", "mt-items");
    entries.forEach(function (e, i) {
      var li = el("li", "mt-item");
      var main = el("button", "mt-item-main");
      main.type = "button";
      main.appendChild(el("span", "mt-item-text", e.text));
      main.appendChild(el("span", "mt-item-out", e.out));
      main.appendChild(el("span", "mt-item-langs", langName(e.from) + " → " + langName(e.to)));
      main.addEventListener("click", function () { load(e); });
      var x = el("button", "mt-item-x", "×");
      x.type = "button";
      x.title = t("mtRemove");
      x.addEventListener("click", function () { removeEntry(key, i); });
      li.appendChild(main);
      li.appendChild(x);
      ul.appendChild(li);
    });
    els.list.appendChild(ul);
    if (state.list === "history") {
      var clear = el("button", "btn mt-list-clear", t("mtClearHistory"));
      clear.type = "button";
      clear.addEventListener("click", function () { writeList(HISTORY_KEY, []); render(); });
      els.list.appendChild(clear);
    }
  }

  function render() {
    renderTabs();
    renderOut();
    renderCount();
    renderRoute();
    renderActions();
    renderMsg();
    renderList();
  }

  /* ---- start-up and language changes ---- */

  function init() {
    els.input = $("mtInput");
    if (!els.input) return;
    els.src = $("mtSrcTabs");
    els.dst = $("mtDstTabs");
    els.swap = $("mtSwap");
    els.count = $("mtCount");
    els.route = $("mtRoute");
    els.out = $("mtOut");
    els.copy = $("mtCopy");
    els.star = $("mtStar");
    els.clear = $("mtClear");
    els.msg = $("mtMsg");
    els.list = $("mtList");
    els.histBtn = $("mtHistoryBtn");
    els.savedBtn = $("mtSavedBtn");
    state.input = els.input.value;
    els.input.addEventListener("input", onInput);
    els.input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); translateNow(); }
    });
    els.swap.addEventListener("click", swap);
    els.copy.addEventListener("click", copyOut);
    els.star.addEventListener("click", toggleSave);
    els.clear.addEventListener("click", clearAll);
    els.histBtn.addEventListener("click", function () { toggleList("history"); });
    els.savedBtn.addEventListener("click", function () { toggleList("saved"); });
    render();
  }

  /* the language changed: the labels, the list and the messages are written again in the new language */
  function refresh() {
    if (!els.input) return;
    render();
  }

  Site.miniTranslator = { init: init, refresh: refresh };
})();
