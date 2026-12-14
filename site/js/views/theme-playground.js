/* Utility view: Theme Playground. Makes a theme of this site from its files, or imports a theme zip.
   - The library lists the saved themes in this browser; choose one to edit it. Each theme is a set of files.
   - Files: every text file (CSS, JavaScript, JSON, text) can be edited here, and files can be added and deleted.
     Images and fonts are kept as they are and can be used from CSS (url()) or JavaScript (PlaygroundTheme.asset()).
   - Name: the name box writes "name" into theme.json.
   - Live preview: while this view is open, the CSS of the theme shows on the page at once. JavaScript runs when the
     theme is applied; Apply saves and reloads the page.
   - Import: a zip is read as it is. Every .css and .js file in it is part of the theme; theme.json is optional. The
     report says what was found; the zip can also be dropped on the library panel.
   - Export: the theme as a zip, which imports back the same way.
   - An imported theme's JavaScript asks for approval before it runs. A theme made here is trusted.
   Texts: site/js/data/i18n (<lang>.js and <lang>-tools.js) (the tp* keys). Core: site/js/core/theme-zip.js, theme-model.js, site-theme.js. */
(function () {
  var Site = window.Site;
  var ACCEPT_NEW = /\.(css|js|json|txt|md|html|htm)$/i;
  var TYPE_KEY = { css: "tpTypeCss", js: "tpTypeJs", json: "tpTypeJson", text: "tpTypeText", asset: "tpTypeAsset", other: "tpTypeOther" };
  var M = function () { return Site.themeModel; };
  var Z = function () { return Site.themeZip; };
  var T = function () { return Site.siteTheme; };
  var STATE = { list: [], cur: null, path: null, dirty: false, report: null, banner: false, binUrl: null };
  var els = {};
  var previewTimer = null;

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

  function setMsg(text, isError) {
    els.msg.textContent = text || "";
    els.msg.className = "tp-msg" + (isError ? " tp-error" : "");
  }

  /* an error with a message key (e.key, with e.vars) is shown in the current language; anything else is shown as it is */
  function failure(e) {
    if (e && e.key) setMsg(t(e.key, e.vars), true);
    else setMsg(t("tpError", { err: (e && e.message) || String(e) }), true);
  }

  function keyed(key, vars) {
    var e = new Error(key);
    e.key = key;
    e.vars = vars;
    return e;
  }

  function viewOpen() { return document.body.classList.contains("themeplayground-open"); }

  function copyTheme(th) {
    return {
      id: th.id, name: th.name, source: th.source, approvedFingerprint: th.approvedFingerprint || null,
      listed: !!th.listed, updated: th.updated, text: Object.assign({}, th.text), bin: Object.assign({}, th.bin)
    };
  }

  function allPaths() {
    return Object.keys(STATE.cur.text).concat(Object.keys(STATE.cur.bin)).sort();
  }

  /* the file to open first: the first CSS file, else the first file */
  function firstPath(th) {
    var paths = Object.keys(th.text).concat(Object.keys(th.bin)).sort();
    var css = paths.filter(function (p) { return p in th.text && M().typeOf(p) === "css"; });
    return css[0] || paths[0] || null;
  }

  function markDirty() {
    STATE.dirty = true;
    els.unsaved.hidden = false;
  }

  function markClean() {
    STATE.dirty = false;
    els.unsaved.hidden = true;
  }

  /* ---- the library ---- */

  function reloadList() {
    return T().list().then(function (rows) {
      STATE.list = rows;
      renderList();
    });
  }

  function renderList() {
    var active = T().activeId();
    els.list.textContent = "";
    els.empty.hidden = STATE.list.length > 0;
    STATE.list.forEach(function (th) {
      var li = el("li", "tp-item" + (STATE.cur && STATE.cur.id === th.id ? " tp-on" : ""));
      var pick = el("button", "tp-pick", th.name);
      pick.type = "button";
      pick.addEventListener("click", function () { choose(th.id, false); });
      li.appendChild(pick);
      var tags = el("span", "tp-tags");
      tags.appendChild(el("span", "tp-tag", t(th.source === "imported" ? "tpImported" : "tpCreated")));
      if (active === th.id) tags.appendChild(el("span", "tp-tag tp-tag-on", t("tpActive")));
      li.appendChild(tags);
      els.list.appendChild(li);
    });
  }

  /* opens a theme for editing; unsaved changes to the current one are asked about unless skipConfirm */
  function choose(id, skipConfirm) {
    if (STATE.dirty && !skipConfirm && !confirm(t("tpConfirmDiscard"))) return Promise.resolve();
    return T().get(id).then(function (th) {
      if (!th) return reloadList();
      STATE.cur = copyTheme(th);
      STATE.path = firstPath(STATE.cur);
      STATE.banner = false;
      markClean();
      return reloadList().then(function () {
        renderEditor();
        preview();
        setMsg("");
      });
    }).catch(failure);
  }

  /* ---- the editor ---- */

  function renderEditor() {
    var th = STATE.cur;
    els.none.hidden = !!th;
    els.editor.hidden = !th;
    if (!th) return;
    var meta = M().metaOf(th);
    els.name.value = meta && typeof meta.name === "string" ? meta.name : th.name;
    els.nameWarn.hidden = !(th.text["theme.json"] !== undefined && !meta);
    els.source.textContent = t(th.source === "imported" ? "tpImported" : "tpCreated");
    els.unsaved.hidden = !STATE.dirty;
    els.trust.hidden = !STATE.banner;
    els.delFile.disabled = !STATE.path;
    renderFiles();
    renderFile();
    renderReport();
  }

  function renderFiles() {
    els.files.textContent = "";
    allPaths().forEach(function (p) {
      var li = el("li", "tp-file" + (p === STATE.path ? " tp-on" : ""));
      var pick = el("button", "tp-pick", p);
      pick.type = "button";
      pick.addEventListener("click", function () { selectFile(p); });
      li.appendChild(pick);
      li.appendChild(el("span", "tp-tag", t(TYPE_KEY[M().typeOf(p)] || "tpTypeOther")));
      els.files.appendChild(li);
    });
  }

  function selectFile(p) {
    STATE.path = p;
    renderFiles();
    renderFile();
    els.delFile.disabled = !p;
  }

  /* shows the open file: its text in the box, or a note (and the picture, for an image) for a binary file */
  function renderFile() {
    var th = STATE.cur, p = STATE.path;
    var isText = !!p && p in th.text;
    els.code.hidden = !isText;
    els.binary.hidden = isText || !p;
    if (STATE.binUrl) {
      URL.revokeObjectURL(STATE.binUrl);
      STATE.binUrl = null;
    }
    if (isText) {
      els.code.value = th.text[p];
      return;
    }
    if (!p) return;
    var blob = th.bin[p];
    els.binText.textContent = t("tpBinary") + " (" + (blob.size / 1024).toFixed(1) + " KB)";
    if (M().typeOf(p) === "asset" && /^image\//.test(blob.type)) {
      STATE.binUrl = URL.createObjectURL(blob);
      els.img.src = STATE.binUrl;
      els.img.hidden = false;
    } else {
      els.img.removeAttribute("src");
      els.img.hidden = true;
    }
  }

  function renderReport() {
    var r = STATE.report;
    var show = !!(r && STATE.cur && r.id === STATE.cur.id);
    els.report.hidden = !show;
    if (!show) return;
    var c = r.counts;
    els.reportText.textContent = t("tpReport", { css: c.css, js: c.js, assets: c.assets, data: c.data, other: c.other });
    var notes = [];
    if (r.skipped.length) notes.push(t("tpSkipped", { list: r.skipped.join(", ") }));
    if (r.warnings.length) notes.push(t("tpWarn", { list: r.warnings.join("; ") }));
    els.reportNotes.textContent = notes.join(" ");
    els.reportNotes.hidden = !notes.length;
    els.reportNoMeta.hidden = r.hasMeta;
  }

  /* writes the name into theme.json: "bad" when theme.json is not a JSON object, "new" when it was created, else "ok" */
  function setName(name) {
    var th = STATE.cur;
    var meta = M().metaOf(th);
    if (th.text["theme.json"] !== undefined && !meta) return "bad";
    var created = th.text["theme.json"] === undefined;
    meta = meta || {};
    meta.name = name;
    delete th.bin["theme.json"];
    th.text["theme.json"] = JSON.stringify(meta, null, 2) + "\n";
    th.name = name;
    return created ? "new" : "ok";
  }

  /* ---- preview ---- */

  function preview() {
    if (STATE.cur && viewOpen()) T().previewTheme(STATE.cur);
  }

  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(preview, 150);
  }

  /* the preview lasts while this view is open: when it closes, the active theme's CSS comes back */
  function watchView(initiallyOpen) {
    var was = initiallyOpen;
    new MutationObserver(function () {
      var open = viewOpen();
      if (open && !was) preview();
      if (!open && was) T().endPreview();
      was = open;
    }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---- actions ---- */

  function save() {
    if (!STATE.cur) return Promise.resolve(null);
    return T().put(STATE.cur).then(function (th) {
      markClean();
      renderEditor();
      setMsg(t("tpSaved"));
      return reloadList().then(function () { return th; });
    });
  }

  /* saves, then applies: the page reloads with the theme. An imported theme with JavaScript asks for approval first. */
  function apply() {
    if (!STATE.cur) return;
    if (T().canRunJs(STATE.cur)) STATE.cur.listed = true;   /* applied themes are offered in the Layout menu */
    save().then(function () {
      if (!T().canRunJs(STATE.cur)) {
        STATE.banner = true;
        renderEditor();
        return;
      }
      T().setActive(STATE.cur.id);
      location.reload();
    }).catch(failure);
  }

  function trust() {
    if (!STATE.cur) return;
    STATE.cur.approvedFingerprint = M().fingerprint(STATE.cur);
    STATE.cur.listed = true;
    save().then(function () {
      STATE.banner = false;
      T().setActive(STATE.cur.id);
      location.reload();
    }).catch(failure);
  }

  function cancelTrust() {
    STATE.banner = false;
    renderEditor();
  }

  function turnOff() {
    if (!T().activeId()) {
      setMsg(t("tpNotActive"));
      return;
    }
    T().setActive(null);
    location.reload();
  }

  function newTheme() {
    if (STATE.dirty && !confirm(t("tpConfirmDiscard"))) return;
    var name = t("tpDefaultName");
    var th = T().create("created", name, M().starter(name));
    T().put(th).then(function () { return choose(th.id, true); }).catch(failure);
  }

  /* reads a zip and saves it as a new, imported theme; the report says what was found */
  function importZip(file) {
    if (!file) return;
    if (STATE.dirty && !confirm(t("tpConfirmDiscard"))) return;
    file.arrayBuffer()
      .then(function (buf) { return Z().readZip(buf).catch(function (e) { throw keyed("tpBadZip", { err: e.message }); }); })
      .then(function (zipped) {
        var files = M().fromEntries(zipped.entries);
        var meta = M().metaOf({ text: files.text });
        var name = M().describeMeta(meta, file.name.replace(/\.zip$/i, "")).name;
        var th = T().create("imported", name, files);
        var counts = M().report(th);
        if (!counts.css && !counts.js) throw keyed("tpNoThemeFiles");
        return T().put(th).then(function () {
          STATE.report = { id: th.id, counts: counts, skipped: zipped.skipped, warnings: files.warnings, hasMeta: !!meta };
          return choose(th.id, true);
        });
      })
      .catch(failure);
  }

  function exportZip() {
    if (!STATE.cur) return;
    var th = STATE.cur, encoder = new TextEncoder();
    var textPaths = Object.keys(th.text), binPaths = Object.keys(th.bin);
    Promise.all(binPaths.map(function (p) {
      return th.bin[p].arrayBuffer().then(function (buf) { return { path: p, data: new Uint8Array(buf) }; });
    })).then(function (bins) {
      var entries = textPaths.map(function (p) { return { path: p, data: encoder.encode(th.text[p]) }; }).concat(bins);
      if (!th.text["theme.json"] && !th.bin["theme.json"]) {
        entries.push({ path: "theme.json", data: encoder.encode(JSON.stringify({ name: th.name, description: "" }, null, 2) + "\n") });
      }
      entries.sort(function (a, b) { return a.path < b.path ? -1 : a.path > b.path ? 1 : 0; });
      var bytes = Z().writeZip(entries);
      var url = URL.createObjectURL(new Blob([bytes], { type: "application/zip" }));
      var a = document.createElement("a");
      var file = (th.name.replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "") || "theme") + ".zip";
      a.href = url;
      a.download = file;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      setMsg(t("tpExported", { name: file }));
    }).catch(failure);
  }

  function addFile() {
    if (!STATE.cur) return;
    var p = els.newName.value.trim();
    var safe = Z().safePath(p);
    if (!safe || safe !== p || !ACCEPT_NEW.test(p)) {
      setMsg(t("tpBadFileName"), true);
      return;
    }
    if (p in STATE.cur.text || p in STATE.cur.bin) {
      setMsg(t("tpFileExists"), true);
      return;
    }
    STATE.cur.text[p] = "";
    STATE.path = p;
    els.newName.value = "";
    markDirty();
    renderEditor();
    setMsg("");
    els.code.focus();
  }

  /* the window parts: windows.css (window controls and windows) and windows.js (an example window). A file of the
     same name that the theme already has is kept as it is; the CSS file opens either way. */
  function addWindowParts() {
    if (!STATE.cur) return;
    var parts = M().windowParts().text;
    var added = Object.keys(parts).filter(function (p) { return !(p in STATE.cur.text) && !(p in STATE.cur.bin); });
    added.forEach(function (p) { STATE.cur.text[p] = parts[p]; });
    STATE.path = "windows.css";
    if (added.length) markDirty();
    renderEditor();
    preview();
    setMsg(added.length ? t("tpWinAdded", { files: added.join(", ") }) : t("tpWinExists"));
  }

  function deleteFile() {
    if (!STATE.cur || !STATE.path) return;
    if (!confirm(t("tpConfirmDeleteFile"))) return;
    delete STATE.cur.text[STATE.path];
    delete STATE.cur.bin[STATE.path];
    STATE.path = firstPath(STATE.cur);
    markDirty();
    renderEditor();
    preview();
  }

  function deleteTheme() {
    if (!STATE.cur) return;
    if (!confirm(t("tpConfirmDelete"))) return;
    var id = STATE.cur.id, wasActive = T().activeId() === id;
    T().remove(id).then(function () {
      STATE.cur = null;
      STATE.path = null;
      STATE.report = null;
      markClean();
      if (wasActive) {
        T().setActive(null);
        location.reload();
        return;
      }
      T().endPreview();
      renderEditor();
      return reloadList();
    }).catch(failure);
  }

  /* ---- language ---- */

  /* the lists and the notes are built in code, so a language change writes them again */
  function refresh() {
    if (!els.root) return;
    renderList();
    if (STATE.cur) renderEditor();
  }

  /* ---- start-up ---- */

  function init() {
    els.root = document.getElementById("themePlayground");
    if (!els.root) return;
    var ids = { newBtn: "tpNew", importFile: "tpImportFile", list: "tpList", empty: "tpEmpty", libPanel: "tpLibPanel",
                none: "tpNone", editor: "tpEditor", name: "tpName", nameWarn: "tpNameWarn", source: "tpSource",
                unsaved: "tpUnsaved", trust: "tpTrust", trustYes: "tpTrustYes", trustNo: "tpTrustNo", report: "tpReport",
                reportText: "tpReportText", reportNotes: "tpReportNotes", reportNoMeta: "tpReportNoMeta",
                reportClose: "tpReportClose", files: "tpFiles", newName: "tpNewName", addFile: "tpAddFile",
                delFile: "tpDelFile", winParts: "tpWinParts", code: "tpCode", binary: "tpBinary", binText: "tpBinText", img: "tpImg",
                save: "tpSave", apply: "tpApply", off: "tpOff", exportBtn: "tpExport", deleteBtn: "tpDelete", msg: "tpMsg" };
    Object.keys(ids).forEach(function (k) { els[k] = document.getElementById(ids[k]); });
    if (!window.indexedDB) {
      setMsg(t("tpNoIndexedDb"), true);
      els.newBtn.disabled = true;
      els.importFile.disabled = true;
      return;
    }

    els.newBtn.addEventListener("click", newTheme);
    els.importFile.addEventListener("change", function () {
      importZip(els.importFile.files && els.importFile.files[0]);
      els.importFile.value = "";
    });
    els.libPanel.addEventListener("dragover", function (e) {
      if (!e.dataTransfer || Array.prototype.indexOf.call(e.dataTransfer.types, "Files") < 0) return;
      e.preventDefault();
      els.libPanel.classList.add("tp-drop-on");
    });
    els.libPanel.addEventListener("dragleave", function () { els.libPanel.classList.remove("tp-drop-on"); });
    els.libPanel.addEventListener("drop", function (e) {
      e.preventDefault();
      els.libPanel.classList.remove("tp-drop-on");
      importZip(e.dataTransfer.files && e.dataTransfer.files[0]);
    });

    els.name.addEventListener("input", function () {
      if (!STATE.cur) return;
      var v = els.name.value.trim();
      if (!v) return;
      var r = setName(v);
      els.nameWarn.hidden = r !== "bad";
      if (r === "bad") return;
      markDirty();
      if (r === "new") renderFiles();
    });

    els.code.addEventListener("input", function () {
      var th = STATE.cur, p = STATE.path;
      if (!th || !p || !(p in th.text)) return;
      th.text[p] = els.code.value;
      markDirty();
      if (p === "theme.json") {
        var m = M().metaOf(th);
        els.nameWarn.hidden = !!m;
        if (m && typeof m.name === "string" && m.name.trim()) {
          th.name = m.name.trim();
          els.name.value = th.name;
        }
      }
      if (M().typeOf(p) === "css") schedulePreview();
    });
    els.code.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      var s = els.code.selectionStart, en = els.code.selectionEnd, v = els.code.value;
      els.code.value = v.slice(0, s) + "  " + v.slice(en);
      els.code.selectionStart = els.code.selectionEnd = s + 2;
      els.code.dispatchEvent(new Event("input"));
    });

    els.addFile.addEventListener("click", addFile);
    els.newName.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); addFile(); } });
    els.delFile.addEventListener("click", deleteFile);
    els.winParts.addEventListener("click", addWindowParts);
    els.save.addEventListener("click", function () { save().catch(failure); });
    els.apply.addEventListener("click", apply);
    els.off.addEventListener("click", turnOff);
    els.exportBtn.addEventListener("click", exportZip);
    els.deleteBtn.addEventListener("click", deleteTheme);
    els.trustYes.addEventListener("click", trust);
    els.trustNo.addEventListener("click", cancelTrust);
    els.reportClose.addEventListener("click", function () {
      STATE.report = null;
      renderReport();
    });

    watchView(viewOpen());
    reloadList().then(function () {
      if (viewOpen() && STATE.cur) preview();
    }).catch(failure);
  }

  Site.themePlayground = { init: init, refresh: refresh };
})();
