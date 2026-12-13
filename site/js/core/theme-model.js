/* Theme model: what a theme is, and how its files are recognised. A theme has no fixed layout. It is a set of files,
   kept as text (text: { path: string }) or as binary (bin: { path: Blob }):
   - .css files are applied to the page, one <style> each. Their order is the "css" list of theme.json, then the other
     .css files in path order. .js files run the same way, with the "js" list.
   - Images and fonts (png, jpg, gif, webp, svg, ico, woff, woff2, ttf, otf) are assets. A CSS url() that names one,
     or PlaygroundTheme.asset(path) in JavaScript, gives its address.
   - theme.json is optional: { "name", "description", "css", "js" }. Without it the zip's name is the theme's name.
   - Every other file is kept and listed; only PlaygroundTheme.asset() can read it.
   A zip made by zipping a folder is read as if the folder were the root. The browser part is site/js/core/site-theme.js.
   The functions here have no DOM use, so they are tested with Node. */
(function () {
  var Site = (window.Site = window.Site || {});
  var TEXT_TYPES = { css: "css", js: "js", json: "json", txt: "text", md: "text", html: "text", htm: "text" };
  var ASSET_MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp",
                     svg: "image/svg+xml", ico: "image/x-icon", woff: "font/woff", woff2: "font/woff2",
                     ttf: "font/ttf", otf: "font/otf" };
  /* folders that are usual inside a theme; a zip whose only folder is one of these is not treated as a wrapper */
  var CONVENTIONAL = ["css", "js", "assets", "img", "images", "fonts", "styles", "scripts"];
  var STARTER_CSS = "/* CSS of this theme. It loads after the site's own styles, but the site's styles use stronger\n" +
                    "   selectors (such as html body.adwaita-mode), so a rule here needs !important to win. */\n" +
                    "html body {\n  background: #f4efe6 !important;\n}\n";
  var STARTER_JS = "/* JavaScript of this theme. It runs when the page loads with this theme active.\n" +
                   "   PlaygroundTheme.name is the theme's name, and PlaygroundTheme.asset('file.png') gives the address\n" +
                   "   of a file in the theme. */\n" +
                   "console.log('Theme loaded:', PlaygroundTheme.name);\n";

  /* window parts (the Theme Playground's \"Add window parts\"): the controls and windows as CSS, and an example window as JS */
  var WINDOW_CSS = [
    '/* Windows and window controls of this theme (the window parts).',
    '   A window is a .panel with a title bar (.panel-head). Its controls are .wc-b.wc-min, .wc-b.wc-max and',
    '   .wc-b.wc-close; buttons that a script adds with PlaygroundTheme.window() are .wc-custom.',
    '   The site styles use stronger selectors, so each rule here needs !important to win. */',
    '',
    '/* the controls: the drawn glyphs are hidden, and each control shows text instead */',
    '.wc-b svg { display: none !important; }',
    '.wc-min::before { content: "_"; }',
    '.wc-max::before { content: "□"; }',
    '.wc-close::before { content: "×"; }',
    '.wc-b {',
    '  display: inline-flex !important; align-items: center; justify-content: center;',
    '  width: 22px !important; height: 18px !important; margin-left: 2px;',
    '  border: 1px solid #6b6b6b !important; border-radius: 3px !important;',
    '  background: linear-gradient(#f7f7f7, #d6d6d6) !important; color: #222 !important;',
    '  font: 12px/1 sans-serif !important;',
    '}',
    '',
    '/* windows */',
    '.panel { border: 2px solid #3a6ea5 !important; border-radius: 8px !important; }',
    '.panel-head {',
    '  background: linear-gradient(#7fa9e6, #2f5fa6) !important; color: #fff !important;',
    '  border-radius: 6px 6px 0 0 !important;',
    '}',
    '.pg-window-body { padding: 12px; }',
    '',
    '/* the windows a script makes with PlaygroundTheme.window(): at the lower right; the maximized one fills the page */',
    '.pg-window { position: fixed !important; right: 16px; bottom: 16px; width: 280px; z-index: 50; }',
    '.pg-window-max { inset: 16px !important; width: auto !important; }',
    ''
  ].join("\n");
  var WINDOW_JS = [
    '/* Windows of this theme. PlaygroundTheme.window({ title, status, body, buttons, parent }) makes a window',
    '   (a .panel with a title bar and the window controls) and returns it. The controls work: _ hides the body,',
    '   the square toggles the .pg-window-max class, and x removes the window. buttons adds controls before them,',
    '   each { text, title, onClick }. body is HTML text or an element; parent defaults to the body of the page.',
    '   A window made by a script shows on the pages of this site; MiniWin gets the CSS of the theme only. */',
    'PlaygroundTheme.window({',
    '  title: "Theme window",',
    '  status: "theme",',
    '  body: "<p>A window made by this theme script.</p>",',
    '  buttons: [{ text: "?", title: "Help", onClick: function () { console.log("Theme window: help"); } }]',
    '});',
    ''
  ].join("\n");

  /* the files of the window parts, as the Theme Playground adds them */
  function windowParts() {
    return { text: { "windows.css": WINDOW_CSS, "windows.js": WINDOW_JS }, bin: {} };
  }

  function extOf(path) {
    var m = /\.([^./]+)$/.exec(path);
    return m ? m[1].toLowerCase() : "";
  }

  /* what a file is: css, js, json, text, asset, or other (kept, not used) */
  function typeOf(path) {
    var e = extOf(path);
    if (TEXT_TYPES[e]) return TEXT_TYPES[e];
    if (ASSET_MIME[e]) return "asset";
    return "other";
  }

  function mimeOf(path) {
    return ASSET_MIME[extOf(path)] || "application/octet-stream";
  }

  /* the path that "ref" names, seen from the file "from" (a leading "/" means the theme root); null if it leaves the theme */
  function resolve(from, ref) {
    var parts = [];
    if (String(ref).charAt(0) !== "/" && from.indexOf("/") >= 0) parts = from.slice(0, from.lastIndexOf("/")).split("/");
    var segs = String(ref).replace(/^\/+/, "").split("/");
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (s === "" || s === ".") continue;
      if (s === "..") {
        if (!parts.length) return null;
        parts.pop();
      } else {
        parts.push(s);
      }
    }
    return parts.length ? parts.join("/") : null;
  }

  /* theme.json as an object, or null when there is none or it is not a JSON object */
  function metaOf(theme) {
    var text = theme && theme.text && theme.text["theme.json"];
    if (typeof text !== "string") return null;
    try {
      var m = JSON.parse(text);
      return m && typeof m === "object" && !Array.isArray(m) ? m : null;
    } catch (e) {
      return null;
    }
  }

  /* the text files of one type ("css" or "js"), in the order they apply */
  function filesOf(theme, type) {
    var names = Object.keys(theme.text || {}).filter(function (p) { return typeOf(p) === type; });
    var meta = metaOf(theme);
    var order = meta && Array.isArray(meta[type]) ? meta[type] : [];
    var listed = [];
    order.forEach(function (p) {
      if (typeof p === "string" && names.indexOf(p) >= 0 && listed.indexOf(p) < 0) listed.push(p);
    });
    return listed.concat(names.filter(function (p) { return listed.indexOf(p) < 0; }).sort());
  }

  function cssPaths(theme) { return filesOf(theme, "css"); }
  function jsPaths(theme) { return filesOf(theme, "js"); }

  /* a fingerprint of the JavaScript of a theme: any change to it changes the value (used for approval, not security) */
  function fingerprint(theme) {
    var s = jsPaths(theme).map(function (p) { return p + "\n" + theme.text[p]; }).join("\u0000");
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return ("00000000" + h.toString(16)).slice(-8);
  }

  /* the folder the theme's files sit in (with a trailing "/", or "" for the zip's root) */
  function themeRoot(paths) {
    if (!paths.length) return "";
    var manifests = paths.filter(function (p) { return p === "theme.json" || /\/theme\.json$/.test(p); });
    if (manifests.length) {
      manifests.sort(function (a, b) { return a.split("/").length - b.split("/").length; });
      return manifests[0].slice(0, manifests[0].length - "theme.json".length);
    }
    if (paths.some(function (p) { return p.indexOf("/") < 0; })) return "";
    var first = paths[0].split("/")[0];
    var inside = paths.every(function (p) { return p.indexOf(first + "/") === 0; });
    return inside && CONVENTIONAL.indexOf(first) < 0 ? first + "/" : "";
  }

  /* the files of a theme from zip entries [{ path, data }]. Text files become text (when they are UTF-8); the rest
     are binary. Returns { text, bin, warnings } */
  function fromEntries(entries) {
    var root = themeRoot(entries.map(function (e) { return e.path; }));
    var text = {}, bin = {}, warnings = [];
    entries.forEach(function (e) {
      var path = root && e.path.indexOf(root) === 0 ? e.path.slice(root.length) : e.path;
      if (!path) return;
      var type = typeOf(path);
      if (type === "css" || type === "js" || type === "json" || type === "text") {
        var s = Site.themeZip.toText(e.data);
        if (s !== null) {
          text[path] = s;
          return;
        }
        warnings.push(path + " is not UTF-8 text");
      }
      bin[path] = new Blob([e.data], { type: mimeOf(path) });
    });
    return { text: text, bin: bin, warnings: warnings };
  }

  /* the name and description from theme.json, with the fallback name when there is no usable name */
  function describeMeta(meta, fallback) {
    return {
      name: meta && typeof meta.name === "string" && meta.name.trim() ? meta.name.trim() : fallback,
      description: meta && typeof meta.description === "string" ? meta.description : ""
    };
  }

  /* how many files of each kind a theme has. css and js count only the files that are applied */
  function report(theme) {
    var css = cssPaths(theme), js = jsPaths(theme);
    var c = { css: css.length, js: js.length, assets: 0, data: 0, other: 0 };
    var applied = css.concat(js);
    Object.keys(theme.text || {}).concat(Object.keys(theme.bin || {})).forEach(function (p) {
      if (applied.indexOf(p) >= 0) return;
      var t = typeOf(p);
      if (t === "asset") c.assets++;
      else if (t === "json" || t === "text") c.data++;
      else c.other++;
    });
    return c;
  }

  /* the url() references of a CSS file that name a file of the theme, given the address of each such file.
     Other references (data:, http, #...) and names that are not in the theme are left as they are. */
  function rewriteUrls(css, cssPath, urlOf) {
    return css.replace(/url\(\s*(['"]?)([^'")\s]+)\1\s*\)/g, function (whole, quote, ref) {
      if (/^(data:|blob:|https?:|\/\/|#)/i.test(ref)) return whole;
      var path = resolve(cssPath, ref.split(/[?#]/)[0]);
      var address = path ? urlOf(path) : null;
      return address ? 'url("' + address + '")' : whole;
    });
  }

  /* the files of a new theme: theme.json with the name, and a small CSS and JavaScript to start from */
  function starter(name) {
    return {
      text: {
        "theme.json": JSON.stringify({ name: name, description: "" }, null, 2) + "\n",
        "theme.css": STARTER_CSS,
        "theme.js": STARTER_JS
      },
      bin: {}
    };
  }

  Site.themeModel = { typeOf: typeOf, mimeOf: mimeOf, resolve: resolve, metaOf: metaOf, cssPaths: cssPaths,
                      jsPaths: jsPaths, fingerprint: fingerprint, themeRoot: themeRoot, fromEntries: fromEntries,
                      describeMeta: describeMeta, report: report, rewriteUrls: rewriteUrls, starter: starter,
                      windowParts: windowParts };
})();
