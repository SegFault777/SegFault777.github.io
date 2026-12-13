/* Utility view: GitHub Random Pages. Shows one random public GitHub repository link.
   - With no topic and no language, a random repository ID is drawn below the newest one, and one of the repositories
     listed from there (GET /repositories?since=) is picked, so every public repository can come up.
   - With topics and/or a language, GitHub search (topic:, language:) returns the matching repositories and one of them
     is picked at random. Several topics all have to match, as in GitHub search. Search returns at most 1,000 results,
     so with more matches the pick is among the first 1,000 (the view says so).
   - The topic box works like GitHub's topic field: a word ended by a space or a comma becomes a chip with a remove
     button, and Enter turns the word still in the box into a chip. The language box holds one language as a chip.
   Nothing is requested until the button is pressed. The newest repository ID is kept for a day in localStorage.
   Texts: site/js/data/main-i18n.js (the gr* keys). A language without them falls back to Korean, then English. */
(function () {
  var Site = window.Site;
  var API = "https://api.github.com";
  var CACHE_KEY = "miniwin-gh-newest-id";
  var DAY = 24 * 60 * 60 * 1000;
  var LANGUAGES = ["JavaScript", "TypeScript", "Python", "Java", "C", "C++", "C#", "Go", "Rust", "Kotlin", "Swift",
                   "Ruby", "PHP", "Dart", "Shell", "HTML", "CSS", "Assembly", "Nix", "Lua", "Haskell", "Zig"];
  var CAP = 1000;        /* GitHub returns at most 1,000 search results */
  var MAX_TOPICS = 20;   /* GitHub allows 20 topics per repository */
  var TOPIC_RE = /^[a-z0-9][a-z0-9-]*$/;

  var topicEl, topicBoxEl, langEl, langBoxEl, goEl, resultEl;
  var topics = [];       /* the topic chips, in the order they were added */
  var language = "";     /* the language chip, "" when there is none */
  var busy = false;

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

  function failure(kind) { var e = new Error(kind); e.kind = kind; return e; }

  function getJSON(url) {
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } }).then(function (res) {
      if (res.status === 403 || res.status === 429) throw failure("rate");
      if (!res.ok) throw failure("error");
      return res.json();
    }, function () { throw failure("error"); });
  }

  /* the newest repository ID, from the newest repository created in the last 30 days; kept for a day */
  function newestId() {
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (e) {}
    if (cached && cached.id > 0 && Date.now() - cached.at < DAY) return Promise.resolve(cached.id);
    var since = new Date(Date.now() - 30 * DAY).toISOString().slice(0, 10);
    var url = API + "/search/repositories?q=" + encodeURIComponent("created:>" + since) +
              "&sort=created&order=desc&per_page=1";
    return getJSON(url).then(function (data) {
      var id = data.items && data.items[0] ? data.items[0].id : 0;
      if (!id) throw failure("error");
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ id: id, at: Date.now() })); } catch (e) {}
      return id;
    });
  }

  /* no topic and no language: a random ID, then one of the repositories listed after it */
  function randomRepo(attempt) {
    return newestId().then(function (newest) {
      var since = 1 + Math.floor(Math.random() * newest);
      return getJSON(API + "/repositories?since=" + since).then(function (list) {
        if (list.length) return { repo: list[Math.floor(Math.random() * list.length)], note: "grRandomNote" };
        if (attempt >= 2) throw failure("error");
        return randomRepo(attempt + 1);
      });
    });
  }

  /* one or more topics and/or a language: one of the search results, at random (the first CAP when there are more) */
  function searchRepo(topicList, lang) {
    var parts = topicList.map(function (topic) { return "topic:" + topic; });
    if (lang) parts.push("language:" + (/^[a-z0-9-]+$/i.test(lang) ? lang : '"' + lang.replace(/"/g, "") + '"'));
    var base = API + "/search/repositories?q=" + encodeURIComponent(parts.join(" ")) + "&per_page=100&page=";
    return getJSON(base + "1").then(function (first) {
      var total = first.total_count || 0;
      if (!total) return { repo: null, total: 0 };
      var shown = Math.min(total, CAP);
      var i = Math.floor(Math.random() * shown);
      var page = Math.floor(i / 100) + 1;
      var pageData = page === 1 ? Promise.resolve(first) : getJSON(base + page);
      return pageData.then(function (data) {
        var items = data.items || [];
        var repo = items[i % 100] || items[Math.floor(Math.random() * items.length)] || null;
        return { repo: repo, total: total, note: total > CAP ? "grCapNote" : "grFilterNote" };
      });
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function setBusy(on) {
    busy = on;
    goEl.disabled = on;
    goEl.setAttribute("aria-busy", on ? "true" : "false");
  }

  function showMessage(text, isError) {
    resultEl.textContent = "";
    var p = el("p", "gr-status" + (isError ? " gr-error" : ""), text);
    resultEl.appendChild(p);
  }

  /* only GitHub links are shown: the URL comes from the API and is put into an href */
  function safeUrl(url) {
    return typeof url === "string" && /^https:\/\/github\.com\//.test(url) ? url : null;
  }

  function showRepo(repo, noteKey, total) {
    resultEl.textContent = "";
    var card = el("div", "gr-result");
    var title = el("h3", "gr-name");
    var url = safeUrl(repo.html_url);
    var name = url ? el("a", null, repo.full_name || url) : el("span", null, repo.full_name || "");
    if (url) { name.href = url; name.target = "_blank"; name.rel = "noopener"; }
    title.appendChild(name);
    card.appendChild(title);
    card.appendChild(el("p", "gr-desc", repo.description || t("grNoDesc")));
    var lang = document.documentElement.lang || "en";
    card.appendChild(el("p", "gr-note", t(noteKey, { count: (total || 0).toLocaleString(lang) })));
    if (url) {
      var open = el("a", "btn primary", t("grOpen"));
      open.href = url; open.target = "_blank"; open.rel = "noopener";
      card.appendChild(open);
    }
    resultEl.appendChild(card);
  }

  /* the chips of a box, placed before its text box; each chip has a button that removes it */
  function renderChips(box, values, onRemove) {
    var input = box.querySelector("input");
    box.querySelectorAll(".gr-chip").forEach(function (chip) { chip.remove(); });
    values.forEach(function (value, i) {
      var chip = el("span", "gr-chip");
      chip.appendChild(el("span", "gr-chip-text", value));
      var x = el("button", "gr-chip-x", "×");
      x.type = "button";
      x.setAttribute("aria-label", t("grRemove") + " " + value);
      x.addEventListener("click", function () { onRemove(i); input.focus(); });
      chip.appendChild(x);
      box.insertBefore(chip, input);
    });
    box.classList.toggle("has-items", values.length > 0);
  }

  function renderTopics() {
    renderChips(topicBoxEl, topics, function (i) { topics.splice(i, 1); renderTopics(); });
  }

  function renderLanguage() {
    renderChips(langBoxEl, language ? [language] : [], function () { language = ""; renderLanguage(); });
  }

  /* adds one topic; false when it is not a valid topic (the view says why) */
  function addTopic(raw) {
    var topic = raw.trim().toLowerCase();
    if (!topic) return true;
    if (!TOPIC_RE.test(topic)) { showMessage(t("grBadTopic"), true); return false; }
    if (topics.indexOf(topic) !== -1) return true;
    if (topics.length >= MAX_TOPICS) { showMessage(t("grTopicMax"), true); return false; }
    topics.push(topic);
    renderTopics();
    return true;
  }

  /* the word in the topic box becomes a topic; false when the box holds something that is not a valid topic */
  function commitTopicBox() {
    if (!topicEl.value.trim()) { topicEl.value = ""; return true; }
    if (!addTopic(topicEl.value)) return false;
    topicEl.value = "";
    return true;
  }

  /* a space, a comma or a pasted list ends words: each finished word becomes a topic, the unfinished rest stays */
  function splitTopicBox() {
    var parts = topicEl.value.split(/[\s,]+/);
    if (parts.length < 2) return;
    topicEl.value = parts.pop();
    parts.forEach(function (word) { addTopic(word); });
  }

  /* the language box holds one language; a new one replaces the old one. A known name keeps its usual spelling. */
  function setLanguage(raw) {
    var typed = raw.trim();
    if (!typed) return;
    var known = LANGUAGES.filter(function (name) { return name.toLowerCase() === typed.toLowerCase(); })[0];
    language = known || typed;
    langEl.value = "";
    renderLanguage();
  }

  /* what is still typed in the boxes counts when a search starts; false when the topic text is not valid */
  function commitBoxes() {
    if (!commitTopicBox()) return false;
    setLanguage(langEl.value);
    return true;
  }

  function run() {
    if (busy) return;
    if (!commitBoxes()) return;
    setBusy(true);
    showMessage(t("grBusy"));
    var job = (topics.length || language) ? searchRepo(topics.slice(), language) : randomRepo(0);
    job.then(function (res) {
      setBusy(false);
      if (!res.repo) { showMessage(t("grNone"), true); return; }
      showRepo(res.repo, res.note, res.total);
    }, function (err) {
      setBusy(false);
      showMessage(t(err.kind === "rate" ? "grRate" : "grError"), true);
    });
  }

  function init() {
    topicEl = document.getElementById("grTopic");
    if (!topicEl) return;
    topicBoxEl = document.getElementById("grTopicBox");
    langEl = document.getElementById("grLang");
    langBoxEl = document.getElementById("grLangBox");
    goEl = document.getElementById("grGo");
    resultEl = document.getElementById("grResult");
    var list = document.getElementById("grLangList");
    LANGUAGES.forEach(function (name) {
      var o = document.createElement("option");
      o.value = name;
      list.appendChild(o);
    });

    goEl.addEventListener("click", run);

    /* a click on the empty part of a box puts the cursor in its text box */
    [topicBoxEl, langBoxEl].forEach(function (box) {
      box.addEventListener("click", function (e) {
        if (e.target === box) box.querySelector("input").focus();
      });
    });

    topicEl.addEventListener("input", function (e) {
      if (!e.isComposing) splitTopicBox();
    });
    topicEl.addEventListener("keydown", function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (topicEl.value.trim()) commitTopicBox(); else run();
      } else if (e.key === "Backspace" && !topicEl.value && topics.length) {
        topics.pop();
        renderTopics();
      }
    });

    /* a language has spaces in some names ("Jupyter Notebook"), so it becomes a chip with Enter, not with a space */
    langEl.addEventListener("keydown", function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter") {
        e.preventDefault();
        if (langEl.value.trim()) setLanguage(langEl.value); else run();
      } else if (e.key === "Backspace" && !langEl.value && language) {
        language = "";
        renderLanguage();
      }
    });
    /* picking a name from the list (or typing a listed name in full) makes it the chip */
    langEl.addEventListener("change", function () {
      var typed = langEl.value.trim().toLowerCase();
      if (LANGUAGES.some(function (name) { return name.toLowerCase() === typed; })) setLanguage(langEl.value);
    });
  }

  Site.githubRandom = { init: init };
})();
