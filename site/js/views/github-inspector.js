/* Utility view: GitHub Repository Inspector. Enter a GitHub repository address and see its main facts at a glance:
   stars, forks, watchers, open issues, size, license, last commit, latest release, languages with their shares,
   a README preview and a button that copies the GitHub link.
   Nothing is requested until the button is pressed. Each part is requested on its own: a part that fails shows its
   own message and the rest still shows. The README comes from GitHub as HTML and is cleaned here before it is shown
   (see cleanReadme). Texts: site/js/data/i18n (<lang>.js and <lang>-tools.js) (the ri* keys). A language without them falls back to Korean,
   then English. */
(function () {
  var Site = window.Site;
  var API = "https://api.github.com";
  var DAY = 24 * 60 * 60 * 1000;
  var JSON_ACCEPT = "application/vnd.github+json";
  var HTML_ACCEPT = "application/vnd.github.html";
  var OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
  var REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;
  var MAX_LANGS = 8;     /* the language bar shows this many, the rest is one "other" part */

  /* the colours GitHub uses for some languages; others take a colour from the palette */
  var LANG_COLORS = { JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5", Java: "#b07219", Go: "#00ADD8",
    C: "#555555", "C++": "#f34b7d", "C#": "#178600", HTML: "#e34c26", CSS: "#563d7c", Rust: "#dea584", Shell: "#89e051",
    Ruby: "#701516", Kotlin: "#A97BFF", Swift: "#F05138", Dart: "#00B4AB", PHP: "#4F5D95", Vue: "#41b883",
    Assembly: "#6E4C13" };
  var PALETTE = ["#4f8fd6", "#e0813a", "#5bb36b", "#c25b9c", "#d9b43a", "#4fb8b0", "#8a6fd1", "#c9574b"];
  var OTHER_COLOR = "#9e9e9e";

  var inputEl, goEl, resultEl;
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

  function htmlLang() { return document.documentElement.lang || "en"; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function failure(kind) { var e = new Error(kind); e.kind = kind; return e; }

  /* one request. 404 (and 409 for an empty repository) mean "not there", 403/429 mean the rate limit; nothing throws
     for those, so each part can decide what to show. */
  function request(url, accept) {
    return fetch(url, { headers: { Accept: accept } }).then(function (res) {
      if (res.status === 404 || res.status === 409) return { kind: "none" };
      if (res.status === 403 || res.status === 429) return { kind: "rate" };
      if (!res.ok) return { kind: "error" };
      return (accept === HTML_ACCEPT ? res.text() : res.json()).then(function (data) {
        return { kind: "ok", data: data };
      });
    }, function () { return { kind: "error" }; });
  }

  /* "https://github.com/owner/repo", "github.com/owner/repo", "owner/repo", "...repo.git" and "/tree/..." after the
     repository name are accepted; anything else is not a GitHub repository address */
  function parseRepo(text) {
    var s = text.trim();
    var m = s.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^\/?#\s]+)\/([^\/?#\s]+)/i);
    if (!m) m = s.match(/^([^\/?#\s:]+)\/([^\/?#\s:]+)$/);
    if (!m) return null;
    var owner = m[1];
    var repo = m[2].replace(/\.git$/i, "");
    if (!OWNER_RE.test(owner) || !REPO_RE.test(repo) || repo === "." || repo === "..") return null;
    return { owner: owner, repo: repo };
  }

  /* the README as HTML (GitHub's rendering) or, when GitHub sends the JSON form, as the markdown text itself */
  function readme(base) {
    return request(base + "/readme", HTML_ACCEPT).then(function (res) {
      if (res.kind !== "ok") return res;
      var body = res.data;
      if (typeof body === "string") {
        var parsed = null;
        if (body.trim().charAt(0) === "{") { try { parsed = JSON.parse(body); } catch (e) { parsed = null; } }
        if (!parsed) return { kind: "ok", html: body };
        body = parsed;
      }
      if (body && body.encoding === "base64" && typeof body.content === "string") {
        var text = decodeBase64Text(body.content);
        return text === null ? { kind: "error" } : { kind: "ok", markdown: text };
      }
      return { kind: "ok", html: body && typeof body.content === "string" ? body.content : "" };
    });
  }

  /* base64 (GitHub wraps it in line breaks) as UTF-8 text; null when it is not valid */
  function decodeBase64Text(content) {
    try {
      var binary = atob(content.replace(/\s/g, ""));
      if (window.TextDecoder) {
        var bytes = new Uint8Array(binary.length);
        for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return new TextDecoder("utf-8").decode(bytes);
      }
      return decodeURIComponent(escape(binary));
    } catch (e) {
      return null;
    }
  }

  /* the repository, then the parts that belong to it (each may be "none", "rate" or "error" on its own) */
  function inspect(ref) {
    var base = API + "/repos/" + encodeURIComponent(ref.owner) + "/" + encodeURIComponent(ref.repo);
    return request(base, JSON_ACCEPT).then(function (main) {
      if (main.kind === "none") throw failure("notfound");
      if (main.kind !== "ok") throw failure(main.kind);
      return Promise.all([
        request(base + "/languages", JSON_ACCEPT),
        request(base + "/releases/latest", JSON_ACCEPT),
        request(base + "/commits?per_page=1", JSON_ACCEPT),
        readme(base)
      ]).then(function (parts) {
        return { ref: ref, info: main.data, languages: parts[0], release: parts[1], commits: parts[2], readme: parts[3] };
      });
    });
  }

  /* ---- README: GitHub's HTML, cleaned so that nothing in it can run or change this page ---- */

  var KEEP = { P: 1, BR: 1, H1: 1, H2: 1, H3: 1, H4: 1, H5: 1, H6: 1, A: 1, IMG: 1, UL: 1, OL: 1, LI: 1, CODE: 1,
    PRE: 1, EM: 1, STRONG: 1, B: 1, I: 1, BLOCKQUOTE: 1, TABLE: 1, THEAD: 1, TBODY: 1, TR: 1, TH: 1, TD: 1, HR: 1,
    SPAN: 1, DIV: 1, SUP: 1, SUB: 1, DEL: 1, KBD: 1, DETAILS: 1, SUMMARY: 1, INPUT: 1 };
  /* removed with everything inside them */
  var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, FORM: 1, BUTTON: 1, SELECT: 1, TEXTAREA: 1, SVG: 1,
    MATH: 1, TEMPLATE: 1, NOSCRIPT: 1, LINK: 1, META: 1, BASE: 1, SOURCE: 1 };
  /* the attributes that survive; everything else (class, id, style, on*, srcset ...) is removed */
  var ATTRS = { A: ["href", "title", "target", "rel"], IMG: ["src", "alt", "title", "width", "height", "loading",
    "referrerpolicy"], TD: ["colspan", "rowspan", "align"], TH: ["colspan", "rowspan", "align"], OL: ["start"],
    DETAILS: ["open"], INPUT: ["type", "checked", "disabled"] };

  /* an absolute http(s) or mailto address, resolved against the repository; null for anything else */
  function resolveUrl(value, base) {
    var s = (value || "").trim();
    if (!s || s.charAt(0) === "#") return null;   /* an in-page anchor would change the address and the page's view */
    var u;
    try { u = new URL(s, base); } catch (e) { return null; }
    return /^(https?|mailto):$/.test(u.protocol) ? u.href : null;
  }

  /* walks the parsed README: unknown tags are removed but their text is kept, dropped tags go with their content */
  function cleanNode(node, linkBase, imageBase) {
    Array.prototype.slice.call(node.childNodes).forEach(function (child) {
      if (child.nodeType === 3) return;                           /* text */
      if (child.nodeType !== 1) { node.removeChild(child); return; }   /* comments and the like */
      var tag = child.tagName.toUpperCase();
      if (tag === "PICTURE") {                                    /* keep its image, drop the sources */
        cleanNode(child, linkBase, imageBase);
        unwrap(child);
        return;
      }
      if (DROP[tag]) { node.removeChild(child); return; }
      cleanNode(child, linkBase, imageBase);
      var keep = !!KEEP[tag];
      if (keep && tag === "A") {
        var href = resolveUrl(child.getAttribute("href"), linkBase);
        if (href) child.setAttribute("href", href); else keep = false;
      }
      if (keep && tag === "IMG") {
        var src = resolveUrl(child.getAttribute("src"), imageBase);
        if (src && src.indexOf("https://") === 0) {
          child.setAttribute("src", src);
          child.setAttribute("loading", "lazy");
          child.setAttribute("referrerpolicy", "no-referrer");
        } else {
          keep = false;
        }
      }
      if (keep && tag === "INPUT" && (child.getAttribute("type") || "").toLowerCase() !== "checkbox") keep = false;
      if (!keep) { unwrap(child); return; }
      if (tag === "A") { child.setAttribute("target", "_blank"); child.setAttribute("rel", "noopener noreferrer"); }
      var allowed = ATTRS[tag] || [];
      Array.prototype.slice.call(child.attributes).forEach(function (attr) {
        if (allowed.indexOf(attr.name) < 0) child.removeAttribute(attr.name);
      });
    });
  }

  function unwrap(node) {
    while (node.firstChild) node.parentNode.insertBefore(node.firstChild, node);
    node.parentNode.removeChild(node);
  }

  /* the README HTML as nodes that are safe to put on this page */
  function cleanReadme(html, owner, repo, branch) {
    var doc = new DOMParser().parseFromString(String(html), "text/html");
    var root = doc.body;
    var base = "https://github.com/" + owner + "/" + repo + "/blob/" + branch + "/";
    var imageBase = "https://raw.githubusercontent.com/" + owner + "/" + repo + "/" + branch + "/";
    cleanNode(root, base, imageBase);
    var nodes = [];
    while (root.firstChild) nodes.push(root.removeChild(root.firstChild));
    return nodes;
  }

  /* ---- small helpers for the result ---- */

  function fmt(n) { return (n || 0).toLocaleString(htmlLang()); }

  function sizeText(kb) {
    if (typeof kb !== "number") return "—";
    var lang = htmlLang();
    if (kb < 1024) return kb.toLocaleString(lang) + " KB";
    var mb = kb / 1024;
    if (mb < 1024) return mb.toLocaleString(lang, { maximumFractionDigits: 1 }) + " MB";
    return (mb / 1024).toLocaleString(lang, { maximumFractionDigits: 2 }) + " GB";
  }

  function shortDate(iso) {
    var d = new Date(iso);
    return isNaN(d.getTime()) ? "" : d.toLocaleDateString(htmlLang());
  }

  /* "3 days ago", "2 months ago" in the page language; empty when the browser cannot do it */
  function timeAgo(iso) {
    var time = Date.parse(iso);
    if (isNaN(time) || !window.Intl || !Intl.RelativeTimeFormat) return "";
    var rtf = new Intl.RelativeTimeFormat(htmlLang(), { numeric: "auto" });
    var secs = (time - Date.now()) / 1000;
    var units = [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600]];
    for (var i = 0; i < units.length; i++) {
      if (Math.abs(secs) >= units[i][1]) return rtf.format(Math.round(secs / units[i][1]), units[i][0]);
    }
    return rtf.format(Math.round(secs / 60), "minute");
  }

  /* only GitHub links are shown: the URL comes from the API and is put into an href */
  function safeUrl(url) {
    return typeof url === "string" && /^https:\/\/github\.com\//.test(url) ? url : null;
  }

  function setBusy(on) {
    busy = on;
    goEl.disabled = on;
    goEl.setAttribute("aria-busy", on ? "true" : "false");
  }

  function showMessage(text, isError) {
    resultEl.textContent = "";
    resultEl.appendChild(el("p", "gr-status" + (isError ? " gr-error" : ""), text));
  }

  function messageFor(err) {
    if (err.kind === "notfound") return t("riNotFound");
    if (err.kind === "rate") return t("riRate");
    return t("riError");
  }

  /* ---- the parts of the result ---- */

  function stat(label, value, sub) {
    var box = el("div", "ri-stat");
    box.appendChild(el("div", "ri-stat-label", label));
    box.appendChild(value);
    if (sub) box.appendChild(el("div", "ri-stat-sub", sub));
    return box;
  }

  function statValue(text) { return el("div", "ri-stat-value", text); }

  function sectionTitle(key) { return el("h3", "ri-h", t(key)); }

  /* the stat tiles; a part that could not be loaded shows the error text in its tile */
  function statsBlock(d) {
    var info = d.info, box = el("div", "ri-stats");
    box.appendChild(stat(t("riStars"), statValue(fmt(info.stargazers_count))));
    box.appendChild(stat(t("riForks"), statValue(fmt(info.forks_count))));
    box.appendChild(stat(t("riWatchers"), statValue(fmt(info.subscribers_count))));
    box.appendChild(stat(t("riIssues"), statValue(fmt(info.open_issues_count)), t("riIssuesNote")));
    box.appendChild(stat(t("riSize"), statValue(sizeText(info.size))));
    var license = info.license && info.license.name ? info.license.name : t("riNoLicense");
    box.appendChild(stat(t("riLicense"), statValue(license)));

    var c = d.commits;
    if (c.kind === "ok" && c.data && c.data[0]) {
      var commit = c.data[0];
      var when = (commit.commit && commit.commit.committer && commit.commit.committer.date) ||
                 (commit.commit && commit.commit.author && commit.commit.author.date) || "";
      var message = ((commit.commit && commit.commit.message) || "").split("\n")[0];
      var link = el("a", null, shortDate(when) + (timeAgo(when) ? " · " + timeAgo(when) : ""));
      var commitUrl = safeUrl(commit.html_url);
      if (commitUrl) { link.href = commitUrl; link.target = "_blank"; link.rel = "noopener noreferrer"; }
      var value = el("div", "ri-stat-value"); value.appendChild(link);
      box.appendChild(stat(t("riCommit"), value, message.length > 80 ? message.slice(0, 80) + "…" : message));
    } else {
      box.appendChild(stat(t("riCommit"), statValue(c.kind === "none" ? t("riNone") : t("riSectionError"))));
    }

    var r = d.release;
    if (r.kind === "ok" && r.data) {
      var rel = el("a", null, r.data.tag_name || r.data.name || "—");
      var relUrl = safeUrl(r.data.html_url);
      if (relUrl) { rel.href = relUrl; rel.target = "_blank"; rel.rel = "noopener noreferrer"; }
      var relValue = el("div", "ri-stat-value"); relValue.appendChild(rel);
      box.appendChild(stat(t("riRelease"), relValue, shortDate(r.data.published_at || "")));
    } else {
      box.appendChild(stat(t("riRelease"), statValue(r.kind === "none" ? t("riNoRelease") : t("riSectionError"))));
    }
    return box;
  }

  function colorFor(name, index) {
    return Object.prototype.hasOwnProperty.call(LANG_COLORS, name) ? LANG_COLORS[name] : PALETTE[index % PALETTE.length];
  }

  /* the language shares: a bar and a legend, largest first; more than MAX_LANGS are gathered into "other" */
  function languagesBlock(res) {
    var sec = el("section", "ri-section");
    sec.appendChild(sectionTitle("riLanguages"));
    if (res.kind === "error" || res.kind === "rate") { sec.appendChild(el("p", "gr-note", t("riSectionError"))); return sec; }
    var data = res.kind === "ok" && res.data ? res.data : {};
    var entries = Object.keys(data).map(function (name) { return { name: name, bytes: data[name] || 0 }; })
      .filter(function (e) { return e.bytes > 0; })
      .sort(function (a, b) { return b.bytes - a.bytes; });
    if (!entries.length) { sec.appendChild(el("p", "gr-note", t("riNoLanguages"))); return sec; }
    var total = entries.reduce(function (sum, e) { return sum + e.bytes; }, 0);
    var parts = entries.slice(0, MAX_LANGS).map(function (e, i) {
      return { name: e.name, bytes: e.bytes, color: colorFor(e.name, i) };
    });
    var rest = entries.slice(MAX_LANGS);
    if (rest.length) {
      parts.push({ name: t("riOther") + " (" + rest.length + ")", bytes: rest.reduce(function (s, e) { return s + e.bytes; }, 0),
                   color: OTHER_COLOR });
    }
    var bar = el("div", "ri-bar");
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", parts.map(function (p) { return p.name + " " + share(p.bytes, total); }).join(", "));
    var legend = el("ul", "ri-legend");
    parts.forEach(function (p) {
      var pct = share(p.bytes, total);
      var seg = el("span");
      seg.style.width = (p.bytes / total * 100) + "%";
      seg.style.background = p.color;
      seg.title = p.name + " " + pct;
      bar.appendChild(seg);
      var item = el("li", "ri-legend-item");
      var dot = el("span", "ri-dot");
      dot.style.background = p.color;
      item.appendChild(dot);
      item.appendChild(el("span", "ri-legend-name", p.name));
      item.appendChild(el("span", "ri-legend-pct", pct));
      legend.appendChild(item);
    });
    sec.appendChild(bar);
    sec.appendChild(legend);
    return sec;
  }

  function share(bytes, total) {
    var pct = bytes / total * 100;
    var lang = htmlLang();
    if (pct < 0.1) return "<0.1%";
    return pct.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%";
  }

  function readmeBlock(d) {
    var info = d.info, sec = el("section", "ri-section");
    sec.appendChild(sectionTitle("riReadme"));
    var res = d.readme;
    if (res.kind === "none") { sec.appendChild(el("p", "gr-note", t("riNoReadme"))); return sec; }
    if (res.kind !== "ok") { sec.appendChild(el("p", "gr-note", t("riSectionError"))); return sec; }
    var box = el("div", "ri-readme");
    box.setAttribute("tabindex", "0");
    if (typeof res.markdown === "string") {
      box.classList.add("ri-readme-text");
      box.textContent = res.markdown;
    } else {
      cleanReadme(res.html || "", d.ref.owner, d.ref.repo, info.default_branch || "HEAD").forEach(function (node) {
        box.appendChild(node);
      });
    }
    sec.appendChild(box);
    var full = safeUrl(info.html_url);
    if (full) {
      var more = el("a", "ri-more", t("riReadmeFull"));
      more.href = full + "#readme"; more.target = "_blank"; more.rel = "noopener noreferrer";
      sec.appendChild(more);
    }
    return sec;
  }

  /* the GitHub link on the clipboard; the older text-area way is the fallback */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      if (ok) resolve(); else reject(failure("copy"));
    });
  }

  function showReport(d) {
    var info = d.info;
    resultEl.textContent = "";
    var card = el("div", "ri-report");

    var head = el("div", "ri-head");
    var title = el("h3", "ri-title");
    var name = el("a", null, info.full_name || (d.ref.owner + "/" + d.ref.repo));
    var url = safeUrl(info.html_url);
    if (url) { name.href = url; name.target = "_blank"; name.rel = "noopener noreferrer"; }
    title.appendChild(name);
    head.appendChild(title);
    if (info.description) head.appendChild(el("p", "ri-desc", info.description));
    var flags = [];
    if (info.archived) flags.push(t("riArchived"));
    if (info.fork) flags.push(t("riFork"));
    if (flags.length) {
      var row = el("div", "ri-flags");
      flags.forEach(function (f) { row.appendChild(el("span", "ri-flag", f)); });
      head.appendChild(row);
    }
    card.appendChild(head);

    var actions = el("div", "ri-actions");
    if (url) {
      var open = el("a", "btn primary", t("riOpen"));
      open.href = url; open.target = "_blank"; open.rel = "noopener noreferrer";
      actions.appendChild(open);
    }
    var copy = el("button", "btn", t("riCopy"));
    copy.type = "button";
    var copied = el("span", "ri-copy-status");
    copied.setAttribute("aria-live", "polite");
    copy.addEventListener("click", function () {
      if (!url) return;
      copyText(url).then(function () {
        copied.textContent = t("riCopied");
        copied.className = "ri-copy-status";
      }, function () {
        copied.textContent = t("riCopyFail");
        copied.className = "ri-copy-status gr-error";
      });
    });
    actions.appendChild(copy);
    actions.appendChild(copied);
    card.appendChild(actions);

    card.appendChild(statsBlock(d));
    card.appendChild(languagesBlock(d.languages));
    card.appendChild(readmeBlock(d));
    resultEl.appendChild(card);
  }

  function run() {
    if (busy) return;
    var ref = parseRepo(inputEl.value);
    if (!ref) { showMessage(t("riBadUrl"), true); return; }
    setBusy(true);
    showMessage(t("riBusy"));
    inspect(ref).then(function (data) {
      setBusy(false);
      showReport(data);
    }, function (err) {
      setBusy(false);
      showMessage(messageFor(err), true);
    });
  }

  function init() {
    inputEl = document.getElementById("riUrl");
    if (!inputEl) return;
    goEl = document.getElementById("riGo");
    resultEl = document.getElementById("riResult");
    goEl.addEventListener("click", run);
    inputEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); run(); }
    });
  }

  Site.githubInspector = { init: init, parseRepo: parseRepo, cleanReadme: cleanReadme };
})();
