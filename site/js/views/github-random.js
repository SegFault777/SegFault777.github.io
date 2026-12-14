/* Utility view: GitHub Random Pages. Shows random public GitHub repository links: one, or up to 25 with the count box.
   - With no topic and no language, random repository IDs are drawn below the newest one, and the repositories listed
     from there (GET /repositories?since=) are picked, so every public repository can come up.
   - With topics and/or a language, GitHub search (topic:, language:) returns the matching repositories and some of them
     are picked at random. Several topics all have to match, as in GitHub search. Search returns at most 1,000 results,
     so with more matches the picks are among the first 1,000 (the view says so).
   - Every link is a different repository. The count box takes a whole number from 1 to 25.
   - The topic and language boxes work like GitHub's topic field: a word ended by a space (a comma too, in the topic box)
     becomes a chip with a remove button, and Enter turns the word still in the box into a chip. The language box holds
     one language, so a new one replaces the old one. A name with a space, such as "Jupyter Notebook", waits for its
     second word before it becomes a chip.
   Nothing is requested until the button is pressed. The newest repository ID is kept for a day in localStorage.
   Texts: site/js/data/i18n (<lang>.js and <lang>-tools.js) (the gr* keys). A language without them falls back to Korean, then English. */
(function () {
  var Site = window.Site;
  var API = "https://api.github.com";
  var CACHE_KEY = "miniwin-gh-newest-id";
  var DAY = 24 * 60 * 60 * 1000;
  var LANGUAGES = ["JavaScript", "TypeScript", "Python", "Java", "C", "C++", "C#", "Go", "Rust", "Kotlin", "Swift",
                   "Ruby", "PHP", "Dart", "Shell", "HTML", "CSS", "Assembly", "Nix", "Lua", "Haskell", "Zig",
                   "Jupyter Notebook", "Emacs Lisp", "Common Lisp", "Vim Script",
                   "Ada", "Batchfile", "Clojure", "CMake", "COBOL", "CoffeeScript", "Crystal", "D", "Dockerfile",
                   "Elixir", "Elm", "Erlang", "F#", "Fortran", "GDScript", "Gleam", "GLSL", "Groovy", "Julia", "Less",
                   "Makefile", "MATLAB", "Markdown", "Nim", "Objective-C", "OCaml", "Pascal", "Perl", "PowerShell",
                   "Prolog", "PureScript", "R", "Racket", "ReScript", "Scala", "Scheme", "SCSS", "Smalltalk", "Solidity",
                   "SQL", "Svelte", "Tcl", "TeX", "Verilog", "VHDL", "Visual Basic .NET", "Vue", "Wolfram Language",
                   "YAML", "JSON"];
  var CAP = 1000;        /* GitHub returns at most 1,000 search results */
  var PER_PAGE = 100;    /* search results per request */
  var MAX_TOPICS = 20;   /* GitHub allows 20 topics per repository */
  var MAX_LINKS = 25;    /* the most links one press can ask for */
  var TOPIC_RE = /^[a-z0-9][a-z0-9-]*$/;

  var topicEl, topicBoxEl, langEl, langBoxEl, countEl, goEl, resultEl;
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

  /* count different repositories from the listings after random IDs; a few listings are enough for up to 25 */
  function randomRepos(count) {
    return newestId().then(function (newest) {
      var found = [];
      function draw(n) {
        var since = 1 + Math.floor(Math.random() * newest);
        return getJSON(API + "/repositories?since=" + since).then(function (list) {
          found = uniqueById(found.concat(list));
          if (found.length >= count || n >= 3) return found;
          return draw(n + 1);
        });
      }
      return draw(0).then(function (all) {
        if (!all.length) throw failure("error");
        return { repos: pickRandom(all, count), note: "grRandomNote" };
      });
    });
  }

  /* topics and/or a language: count different repositories from the search results (the first CAP when there are more).
     Page 1 is always requested for the total; a few random pages supply the rest, so a request is not made per link. */
  function searchRepos(topicList, lang, count) {
    var parts = topicList.map(function (topic) { return "topic:" + topic; });
    if (lang) parts.push("language:" + (/^[a-z0-9-]+$/i.test(lang) ? lang : '"' + lang.replace(/"/g, "") + '"'));
    var base = API + "/search/repositories?q=" + encodeURIComponent(parts.join(" ")) + "&per_page=" + PER_PAGE + "&page=";
    return getJSON(base + "1").then(function (first) {
      var total = first.total_count || 0;
      if (!total) return { repos: [], total: 0 };
      var pages = Math.ceil(Math.min(total, CAP) / PER_PAGE);
      var chosen = pickRandom(pageNumbers(pages), 1 + Math.ceil(count / 10));
      var fetches = chosen.map(function (p) { return p === 1 ? Promise.resolve(first) : getJSON(base + p); });
      return Promise.all(fetches).then(function (datas) {
        var pool = [];
        datas.forEach(function (data) { pool = pool.concat(data.items || []); });
        return {
          repos: pickRandom(uniqueById(pool), count),
          total: total,
          note: total > CAP ? "grCapNote" : "grFilterNote"
        };
      });
    });
  }

  function pageNumbers(n) {
    var list = [];
    for (var p = 1; p <= n; p++) list.push(p);
    return list;
  }

  /* the list without repeated repositories (the first of each ID is kept) */
  function uniqueById(list) {
    var seen = {};
    return list.filter(function (repo) {
      if (seen[repo.id]) return false;
      seen[repo.id] = true;
      return true;
    });
  }

  /* count different items picked at random (all of them when there are fewer) */
  function pickRandom(list, count) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy.slice(0, count);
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

  /* one link: a card with an open button */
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

  /* several links: a numbered list, with a line first when fewer links than asked for were found */
  function showRepos(repos, noteKey, total, asked) {
    if (asked === 1 && repos.length === 1) { showRepo(repos[0], noteKey, total); return; }
    resultEl.textContent = "";
    var lang = document.documentElement.lang || "en";
    resultEl.appendChild(el("p", "gr-note", t(noteKey, { count: (total || 0).toLocaleString(lang) })));
    if (repos.length < asked) {
      resultEl.appendChild(el("p", "gr-note", t("grFewNote", { shown: repos.length.toLocaleString(lang) })));
    }
    var list = el("ol", "gr-list");
    repos.forEach(function (repo) {
      var item = el("li", "gr-item");
      var title = el("h3", "gr-name");
      var url = safeUrl(repo.html_url);
      var name = url ? el("a", null, repo.full_name || url) : el("span", null, repo.full_name || "");
      if (url) { name.href = url; name.target = "_blank"; name.rel = "noopener"; }
      title.appendChild(name);
      item.appendChild(title);
      item.appendChild(el("p", "gr-desc", repo.description || t("grNoDesc")));
      list.appendChild(item);
    });
    resultEl.appendChild(list);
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

  /* a space, a comma or a pasted list ends words: each finished word becomes a topic. A word that is not valid stays in
     the box (with the message) so it can be fixed; the unfinished last word stays too. */
  function splitTopicBox() {
    var parts = topicEl.value.split(/[\s,]+/);
    if (parts.length < 2) return;
    var rest = parts.pop();
    var kept = [];
    parts.forEach(function (word) { if (!addTopic(word) && word) kept.push(word); });
    if (rest) kept.push(rest);
    topicEl.value = kept.join(" ");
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

  /* true when the typed text starts a longer name with a space in it, e.g. "Jupyter" of "Jupyter Notebook" */
  function continuesLanguage(typed) {
    var start = typed.toLowerCase() + " ";
    return LANGUAGES.some(function (name) {
      return name.indexOf(" ") !== -1 && name.toLowerCase().indexOf(start) === 0;
    });
  }

  /* what is still typed in the boxes counts when a search starts; false when the topic text is not valid */
  function commitBoxes() {
    if (!commitTopicBox()) return false;
    setLanguage(langEl.value);
    return true;
  }

  /* the number of links: a whole number from 1 to 25; anything else is brought into that range */
  function readCount() {
    var n = parseInt(countEl.value, 10);
    if (isNaN(n)) n = 1;
    n = Math.min(MAX_LINKS, Math.max(1, n));
    countEl.value = String(n);
    return n;
  }

  function run() {
    if (busy) return;
    if (!commitBoxes()) return;
    var count = readCount();
    setBusy(true);
    showMessage(t("grBusy"));
    var job = (topics.length || language) ? searchRepos(topics.slice(), language, count) : randomRepos(count);
    job.then(function (res) {
      setBusy(false);
      if (!res.repos.length) { showMessage(t("grNone"), true); return; }
      showRepos(res.repos, res.note, res.total, count);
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
    countEl = document.getElementById("grCount");
    goEl = document.getElementById("grGo");
    resultEl = document.getElementById("grResult");
    var list = document.getElementById("grLangList");
    LANGUAGES.sort(function (a, b) { return a.localeCompare(b); });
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

    countEl.addEventListener("change", readCount);
    countEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); readCount(); run(); }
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

    /* a space ends the language word and makes it a chip; "Jupyter " waits for "Notebook" */
    langEl.addEventListener("input", function (e) {
      if (e.isComposing || !/\s$/.test(langEl.value)) return;
      var word = langEl.value.trim();
      if (!word) { langEl.value = ""; return; }
      if (continuesLanguage(word)) return;
      setLanguage(word);
    });
    /* Enter makes the typed language a chip, or starts the search when the box is empty */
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
