/* The site's theme. Two things live here:
   - the store: every saved theme, in IndexedDB (assets are binary, so localStorage is too small);
   - the one active theme, whose id is in localStorage. init() runs at start-up: it reads that theme and applies it.
     Its CSS files become <style> elements at the end of the head, in their order, and its JavaScript files become
     <script> elements at the end of the body, each in its own function scope. PlaygroundTheme is set for the theme's code.
   An imported theme's JavaScript runs only after the person approved it. The approval is tied to the JavaScript's
   fingerprint, so any change needs a new approval. A theme made in the Theme Playground is trusted.
   previewTheme() shows a draft's CSS in place of the active theme's CSS (the Theme Playground uses it while it is open);
   endPreview() puts the active theme's CSS back.
   The MiniWin frame gets the same CSS (as text, by message) and the list of applied themes, so a theme styles MiniWin
   too and is offered in its Layout menu. A theme is listed once it has been applied (its `listed` flag). choose() is
   what that menu asks for: a theme's id, or null when a built-in layout was chosen, which turns the theme off.
   Elements this module adds carry data-pg-theme="css" | "js" | "preview". Themes: site/js/core/theme-model.js.
   The Theme Playground: site/js/views/theme-playground.js. */
(function () {
  var Site = (window.Site = window.Site || {});
  var DB_NAME = "miniwin-site-themes", STORE = "themes", ACTIVE_KEY = "miniwin-site-theme";
  var dbPromise = null;
  var previewUrls = [];
  var previewing = false;
  var previewSheets = null;     /* the draft's CSS while a preview is open */
  var active = null;            /* the theme whose CSS is on the page */
  var activeUrls = [];          /* blob addresses of the active theme's assets (revoked when it goes) */
  var activeSheets = [];        /* the active theme's CSS as the frame gets it: [{ path, css }] */
  var jsRunning = null;         /* the id of the theme whose JavaScript runs on this page */
  var listed = [];              /* the applied themes for the frame's Layout menu: [{ id, name }] */

  function M() { return Site.themeModel; }

  /* ---- the store ---- */

  function db() {
    if (!dbPromise) {
      dbPromise = new Promise(function (resolve, reject) {
        if (!window.indexedDB) return reject(new Error("IndexedDB is not available"));
        var req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () { req.result.createObjectStore(STORE, { keyPath: "id" }); };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { dbPromise = null; reject(req.error || new Error("IndexedDB could not be opened")); };
      });
    }
    return dbPromise;
  }

  /* one request in one transaction; resolves with the request's result */
  function run(mode, make) {
    return db().then(function (d) {
      return new Promise(function (resolve, reject) {
        var tx = d.transaction(STORE, mode);
        var req = make(tx.objectStore(STORE));
        tx.oncomplete = function () { resolve(req.result); };
        tx.onerror = tx.onabort = function () { reject(tx.error || new Error("the theme store could not be used")); };
      });
    });
  }

  /* every saved theme, the newest first */
  function list() {
    return run("readonly", function (s) { return s.getAll(); }).then(function (all) {
      return all.sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
    });
  }

  function get(id) { return run("readonly", function (s) { return s.get(id); }); }

  function put(theme) {
    theme.updated = Date.now();
    return run("readwrite", function (s) { return s.put(theme); }).then(function () {
      syncFrame();
      return theme;
    });
  }

  function remove(id) {
    return run("readwrite", function (s) { return s.delete(id); }).then(function (result) {
      syncFrame();
      return result;
    });
  }

  function makeId() {
    return "th-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  /* a new theme record from files { text, bin } */
  function create(source, name, files) {
    return {
      id: makeId(), name: name, source: source, approvedFingerprint: null, listed: false,
      text: files.text || {}, bin: files.bin || {}, updated: Date.now()
    };
  }

  /* ---- the active theme ---- */

  function activeId() {
    try { return localStorage.getItem(ACTIVE_KEY) || null; } catch (e) { return null; }
  }

  function setActive(id) {
    try {
      if (id) localStorage.setItem(ACTIVE_KEY, id);
      else localStorage.removeItem(ACTIVE_KEY);
    } catch (e) {}
  }

  /* an imported theme's JavaScript needs approval for its current text; a made-here theme does not */
  function canRunJs(theme) {
    if (!M().jsPaths(theme).length) return true;
    if (theme.source !== "imported") return true;
    return theme.approvedFingerprint === M().fingerprint(theme);
  }

  /* ---- applying ---- */

  /* a blob address for every asset of the theme; the addresses are added to urls, so they can be revoked later */
  function addresses(theme, urls) {
    var out = {};
    Object.keys(theme.bin || {}).forEach(function (p) {
      if (M().typeOf(p) !== "asset") return;
      out[p] = URL.createObjectURL(theme.bin[p]);
      urls.push(out[p]);
    });
    return out;
  }

  function revokeAddresses(urls) {
    urls.forEach(function (u) { URL.revokeObjectURL(u); });
  }

  function removeElements(kind) {
    document.querySelectorAll('[data-pg-theme="' + kind + '"]').forEach(function (n) { n.parentNode.removeChild(n); });
  }

  /* the CSS of a theme as text, with its assets' addresses in place: the page and the MiniWin frame both use it */
  function sheetsFor(theme, addr) {
    return M().cssPaths(theme).map(function (p) {
      return { path: p, css: M().rewriteUrls(theme.text[p], p, function (q) { return addr[q] || null; }) };
    });
  }

  function addStyles(theme, kind, addr) {
    sheetsFor(theme, addr).forEach(function (s) {
      var st = document.createElement("style");
      st.setAttribute("data-pg-theme", kind);
      st.setAttribute("data-path", s.path);
      st.textContent = s.css;
      document.head.appendChild(st);
    });
  }

  /* ---- windows made by a theme's script: PlaygroundTheme.window() ---- */

  /* the window controls as MiniWin draws them (the same markup, so the theme's CSS for them applies here too) */
  var CONTROL_SVG = {
    min: '<svg class="g-std" viewBox="0 0 10 10"><path d="M2 6.5h6"/></svg><svg class="g-breeze" viewBox="0 0 10 10"><path d="M2.5 3.8L5 6.3l2.5-2.5"/></svg>',
    max: '<svg class="g-std" viewBox="0 0 10 10"><rect x="2.5" y="2.5" width="5" height="5"/></svg><svg class="g-breeze" viewBox="0 0 10 10"><path d="M2.5 6.2L5 3.7l2.5 2.5"/></svg>',
    close: '<svg class="g-std" viewBox="0 0 10 10"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5"/></svg><svg class="g-breeze" viewBox="0 0 10 10"><path d="M2.8 2.8l4.4 4.4M7.2 2.8L2.8 7.2"/></svg>'
  };
  var CONTROL_TITLE = { min: "Minimize", max: "Maximize", close: "Close" };

  /* one window control (a span, as in MiniWin); its content is set by the caller */
  function controlButton(cls, title, onClick) {
    var b = document.createElement("span");
    b.className = "wc-b " + cls;
    b.setAttribute("role", "button");
    b.setAttribute("tabindex", "0");
    b.setAttribute("title", title);
    b.addEventListener("click", onClick);
    return b;
  }

  /* PlaygroundTheme.window({ title, status, body, buttons, parent }): a window (a .panel with a title bar and the window
     controls) that works. _ hides the body, the square toggles .pg-window-max, x removes the window. buttons adds
     controls before them: { text, title, onClick }. body is HTML text or an element. The window goes into parent,
     else into the body of the page. */
  function makeWindow(opts) {
    opts = opts || {};
    var win = document.createElement("div");
    win.className = "panel pg-window";
    var head = document.createElement("div");
    head.className = "panel-head";
    head.setAttribute("data-status", String(opts.status || ""));
    var title = document.createElement("span");
    title.textContent = String(opts.title || "");
    var wc = document.createElement("span");
    wc.className = "wc";
    wc.setAttribute("aria-hidden", "true");
    var body = document.createElement("div");
    body.className = "pg-window-body";
    if (opts.body && typeof opts.body === "object" && opts.body.nodeType) body.appendChild(opts.body);
    else body.innerHTML = String(opts.body == null ? "" : opts.body);

    (Array.isArray(opts.buttons) ? opts.buttons : []).forEach(function (spec) {
      var s = spec || {};
      var own = controlButton("wc-custom", String(s.title || ""), function (e) {
        if (typeof s.onClick === "function") s.onClick.call(win, e);
      });
      own.textContent = String(s.text == null ? "" : s.text);
      wc.appendChild(own);
    });
    ["min", "max", "close"].forEach(function (kind) {
      var b = controlButton("wc-" + kind, CONTROL_TITLE[kind], function () {
        if (kind === "close") {
          if (win.parentNode) win.parentNode.removeChild(win);
        } else if (kind === "max") {
          win.classList.toggle("pg-window-max");
        } else {
          body.hidden = win.classList.toggle("pg-window-min");
        }
      });
      b.innerHTML = CONTROL_SVG[kind];   /* fixed markup written here, not the theme's */
      wc.appendChild(b);
    });

    head.appendChild(title);
    head.appendChild(wc);
    win.appendChild(head);
    win.appendChild(body);
    var parent = opts.parent && opts.parent.nodeType ? opts.parent : document.body;
    parent.appendChild(win);
    return win;
  }

  /* what the theme's own code can use: PlaygroundTheme.name, .files, .asset(path) and .window(options) */
  function makeApi(theme, addr) {
    return {
      name: M().describeMeta(M().metaOf(theme), "Theme").name,
      files: Object.keys(theme.text || {}).concat(Object.keys(theme.bin || {})).sort(),
      asset: function (path) {
        var p = M().resolve("", String(path));
        return p && addr[p] ? addr[p] : null;
      },
      window: function (options) { return makeWindow(options); }
    };
  }

  function runScripts(theme) {
    M().jsPaths(theme).forEach(function (p) {
      var sc = document.createElement("script");
      sc.setAttribute("data-pg-theme", "js");
      sc.setAttribute("data-path", p);
      sc.textContent = "(function () {\n" + theme.text[p] + "\n})();\n//# sourceURL=theme/" + p;
      document.body.appendChild(sc);
    });
  }

  function revokePreview() {
    revokeAddresses(previewUrls);
    previewUrls = [];
  }

  function dropPreview() {
    revokePreview();
    previewing = false;
    previewSheets = null;
  }

  /* what the MiniWin frame shows: the applied themes, the theme on the page, and the CSS on the page (the preview's, while one is open) */
  function publish() {
    if (!Site.bridge) return;
    var rows = listed.slice();
    if (active && !rows.some(function (r) { return r.id === active.id; })) rows.unshift({ id: active.id, name: active.name });
    Site.bridge.send({
      miniwin: "siteTheme",
      themes: rows,
      active: active ? active.id : null,
      sheets: previewing ? previewSheets : activeSheets
    });
  }

  /* reads the store for the frame's list (the applied themes, by name) and sends the state */
  function syncFrame() {
    return list().then(function (rows) {
      listed = rows.filter(function (th) { return th.listed; })
        .map(function (th) { return { id: th.id, name: th.name }; })
        .sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
      publish();
    }).catch(function () { publish(); });
  }

  /* applies a theme: CSS always, JavaScript only when runJs is true */
  function applyTheme(theme, runJs) {
    removeElements("css");
    removeElements("js");
    removeElements("preview");
    dropPreview();
    revokeAddresses(activeUrls);
    activeUrls = [];
    var addr = addresses(theme, activeUrls);
    addStyles(theme, "css", addr);
    activeSheets = sheetsFor(theme, addr);
    active = theme;
    window.PlaygroundTheme = makeApi(theme, addr);
    if (runJs && M().jsPaths(theme).length) {
      runScripts(theme);
      jsRunning = theme.id;
    }
    publish();
  }

  /* turns the theme off on this page: its CSS goes, and the frame is told. Its JavaScript (if it had any) needs a reload. */
  function clearTheme() {
    removeElements("css");
    removeElements("js");
    removeElements("preview");
    dropPreview();
    revokeAddresses(activeUrls);
    activeUrls = [];
    activeSheets = [];
    active = null;
    delete window.PlaygroundTheme;
    publish();
  }

  /* shows a draft's CSS in place of the active theme's CSS, until endPreview() */
  function previewTheme(draft) {
    revokePreview();
    removeElements("preview");
    document.querySelectorAll('style[data-pg-theme="css"]').forEach(function (s) { s.disabled = true; });
    var addr = addresses(draft, previewUrls);
    addStyles(draft, "preview", addr);
    previewSheets = sheetsFor(draft, addr);
    previewing = true;
    publish();
  }

  function endPreview() {
    if (!previewing) return;
    removeElements("preview");
    dropPreview();
    document.querySelectorAll('style[data-pg-theme="css"]').forEach(function (s) { s.disabled = false; });
    publish();
  }

  /* start-up: applies the active theme, if there is one, and sends the frame its list. Failures are logged and the page keeps its own look. */
  function init() {
    var id = activeId();
    var start = id ? get(id) : Promise.resolve(null);
    return start.then(function (theme) {
      if (!theme) {
        if (id) setActive(null);
        return null;
      }
      var runJs = canRunJs(theme);
      if (!runJs) console.warn("Theme \"" + theme.name + "\": its JavaScript was not run, because it has changed since it was approved.");
      applyTheme(theme, runJs);
      return theme;
    }).catch(function (e) {
      console.warn("The site theme was not applied:", e);
      return null;
    }).then(function (theme) {
      return syncFrame().then(function () { return theme; });
    });
  }

  /* the Layout menu of MiniWin asks for a theme (its id), or for null: a built-in layout was chosen, so the theme goes.
     CSS changes at once. A theme's JavaScript cannot be taken back from a running page, so the page reloads when the old
     or the new theme runs JavaScript; start-up then applies the new one. */
  function choose(id) {
    var wanted = id ? get(id) : Promise.resolve(null);
    return wanted.then(function (theme) {
      if (id && !theme) return syncFrame();
      if (theme && active && theme.id === active.id) return syncFrame();
      if (!theme && !active) {
        setActive(null);
        return syncFrame();
      }
      var wasJs = jsRunning !== null;
      var nowJs = !!theme && M().jsPaths(theme).length > 0 && canRunJs(theme);
      setActive(theme ? theme.id : null);
      if (wasJs || nowJs) {
        location.reload();
        return null;
      }
      if (theme) {
        if (M().jsPaths(theme).length) console.warn("Theme \"" + theme.name + "\": its JavaScript was not run, because it has changed since it was approved.");
        applyTheme(theme, false);
      } else {
        clearTheme();
      }
      return syncFrame();
    }).catch(function (e) {
      console.warn("The site theme was not changed:", e);
    });
  }

  Site.siteTheme = {
    init: init, list: list, get: get, put: put, remove: remove, create: create,
    activeId: activeId, setActive: setActive, canRunJs: canRunJs,
    applyTheme: applyTheme, previewTheme: previewTheme, endPreview: endPreview,
    choose: choose, syncFrame: syncFrame
  };
})();
