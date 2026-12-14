/* Utility view: Hex / Binary Viewer. Opens a file in this browser (it is never uploaded) and shows its bytes:
   - hex and ASCII with offsets, one page of 512 bytes at a time: the file is read in slices, so large files are fine;
   - the values at the selected offset as 8-, 16- and 32-bit numbers (and a 32-bit float), little- or big-endian;
   - copy of a byte range as hex (spaced, compact or as C bytes), at most 1 MiB at a time;
   - search for a hex pattern (?? matches any byte) or UTF-8 text, read in chunks that can be stopped;
   - for disk images: the file size and sector count, the boot signature 55 AA, the MBR partition table (with a GPT note),
     and the file type from its first bytes.
   Texts: site/js/data/i18n (<lang>.js and <lang>-tools.js) (the hv* keys). A language without them falls back to Korean, then English. */
(function () {
  var Site = window.Site;
  var ROW = 16;                    /* bytes per row */
  var PAGE = 512;                  /* bytes per page: 32 rows */
  var CHUNK = 4 * 1024 * 1024;     /* search reads this much at a time */
  var MAX_COPY = 1024 * 1024;      /* one copy is at most 1 MiB */
  var MAX_PATTERN = 256;           /* a search pattern is at most 256 bytes */
  var SECTOR = 512;
  var HEAD = 0x8020;               /* the first bytes read for the file type; reaches the ISO 9660 mark at 0x8001 */

  /* file types by their first bytes: at = offset, sig = bytes or text, also = a second check */
  var SIGS = [
    { name: "PNG image", at: 0, sig: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] },
    { name: "JPEG image", at: 0, sig: [0xFF, 0xD8, 0xFF] },
    { name: "GIF image", at: 0, sig: "GIF87a" },
    { name: "GIF image", at: 0, sig: "GIF89a" },
    { name: "BMP image", at: 0, sig: "BM" },
    { name: "TIFF image", at: 0, sig: [0x49, 0x49, 0x2A, 0x00] },
    { name: "TIFF image", at: 0, sig: [0x4D, 0x4D, 0x00, 0x2A] },
    { name: "PDF document", at: 0, sig: "%PDF-" },
    { name: "ZIP archive (ZIP, JAR, APK, DOCX, XLSX ...)", at: 0, sig: [0x50, 0x4B, 0x03, 0x04] },
    { name: "gzip archive", at: 0, sig: [0x1F, 0x8B] },
    { name: "bzip2 archive", at: 0, sig: "BZh" },
    { name: "XZ archive", at: 0, sig: [0xFD, 0x37, 0x7A, 0x58, 0x5A, 0x00] },
    { name: "7-Zip archive", at: 0, sig: [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C] },
    { name: "RAR archive", at: 0, sig: [0x52, 0x61, 0x72, 0x21, 0x1A, 0x07] },
    { name: "ELF executable", at: 0, sig: [0x7F, 0x45, 0x4C, 0x46] },
    { name: "Mach-O executable", at: 0, sig: [0xFE, 0xED, 0xFA, 0xCE] },
    { name: "Mach-O executable", at: 0, sig: [0xFE, 0xED, 0xFA, 0xCF] },
    { name: "Mach-O executable", at: 0, sig: [0xCE, 0xFA, 0xED, 0xFE] },
    { name: "Mach-O executable", at: 0, sig: [0xCF, 0xFA, 0xED, 0xFE] },
    { name: "Java class file or Mach-O fat binary", at: 0, sig: [0xCA, 0xFE, 0xBA, 0xBE] },
    { name: "WebAssembly module", at: 0, sig: [0x00, 0x61, 0x73, 0x6D] },
    { name: "SQLite database", at: 0, sig: "SQLite format 3\u0000" },
    { name: "MP3 audio (ID3 tag)", at: 0, sig: "ID3" },
    { name: "WAV audio (RIFF WAVE)", at: 0, sig: "RIFF", also: { at: 8, sig: "WAVE" } },
    { name: "AVI video (RIFF AVI)", at: 0, sig: "RIFF", also: { at: 8, sig: "AVI " } },
    { name: "OGG container", at: 0, sig: "OggS" },
    { name: "FLAC audio", at: 0, sig: "fLaC" },
    { name: "MP4/MOV video (ftyp box)", at: 4, sig: "ftyp" },
    { name: "ISO 9660 disc image (CD001)", at: 0x8001, sig: "CD001" },
    { name: "ext2/ext3/ext4 file system", at: 1080, sig: [0x53, 0xEF] },
    { name: "NTFS file system", at: 3, sig: "NTFS    " },
    { name: "exFAT file system", at: 3, sig: "EXFAT   " },
    { name: "FAT12 file system", at: 54, sig: "FAT12   " },
    { name: "FAT16 file system", at: 54, sig: "FAT16   " },
    { name: "FAT32 file system", at: 82, sig: "FAT32   " },
    { name: "QCOW2 disk image", at: 0, sig: [0x51, 0x46, 0x49, 0xFB] },
    { name: "VMDK disk image (sparse)", at: 0, sig: "KDMV" },
    { name: "VHD disk image", at: 0, sig: "conectix" },
    { name: "UTF-8 text with byte order mark", at: 0, sig: [0xEF, 0xBB, 0xBF] }
  ];

  /* partition types of the MBR (the common ones) */
  var PART_TYPES = { 0x01: "FAT12", 0x04: "FAT16 (under 32 MB)", 0x05: "Extended", 0x06: "FAT16B",
    0x07: "NTFS / exFAT / HPFS", 0x0B: "FAT32 (CHS)", 0x0C: "FAT32 (LBA)", 0x0E: "FAT16 (LBA)",
    0x0F: "Extended (LBA)", 0x11: "Hidden FAT12", 0x12: "Compaq diagnostics", 0x16: "Hidden FAT16",
    0x17: "Hidden NTFS", 0x1B: "Hidden FAT32", 0x27: "Windows recovery", 0x3C: "PartitionMagic recovery",
    0x42: "Windows dynamic disk", 0x82: "Linux swap", 0x83: "Linux", 0x85: "Linux extended", 0x8E: "Linux LVM",
    0xA5: "FreeBSD", 0xA6: "OpenBSD", 0xA8: "macOS X", 0xAB: "macOS boot", 0xAF: "HFS / HFS+",
    0xEE: "GPT protective", 0xEF: "EFI System", 0xFD: "Linux RAID", 0xFF: "Xenix bad block table" };

  var $ = function (id) { return document.getElementById(id); };
  /* counters that only go up, so a late answer from an older request is always recognised and dropped */
  var tok = { open: 0, page: 0, value: 0, search: 0 };
  var state = newState();

  function newState() {
    return { file: null, size: 0, width: 8, pageStart: 0, page: null, cells: null, anchor: null, end: null,
             little: true, match: null, lastMatch: null, dragging: false };
  }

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

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* n as upper-case hex, at least `width` digits */
  function hex(n, width) {
    var s = Math.floor(n).toString(16).toUpperCase();
    while (s.length < (width || 2)) s = "0" + s;
    return s;
  }

  function alignDown(n, step) { return n - (n % step); }

  function le32(b, o) { return ((b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0); }

  function strBytes(s) {
    var out = [];
    for (var i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 0xFF);
    return out;
  }

  function matchSig(head, at, sig) {
    var b = typeof sig === "string" ? strBytes(sig) : sig;
    if (at + b.length > head.length) return false;
    for (var i = 0; i < b.length; i++) if (head[at + i] !== b[i]) return false;
    return true;
  }

  function humanSize(n) {
    var lang = htmlLang();
    if (n < 1024) return n.toLocaleString(lang) + " B";
    var units = ["KB", "MB", "GB", "TB"], v = n, i = -1;
    do { v /= 1024; i++; } while (v >= 1024 && i < units.length - 1);
    return v.toLocaleString(lang, { maximumFractionDigits: 1 }) + " " + units[i];
  }

  /* a hex offset: "0x1BE", "1be" or "1BE"; null when it is not hex */
  function parseOffset(text) {
    var s = String(text || "").trim().replace(/^0x/i, "");
    if (!/^[0-9a-fA-F]{1,13}$/.test(s)) return null;
    return parseInt(s, 16);
  }

  /* a search pattern: hex bytes (pairs, spaces and commas allowed, ?? = any byte) or UTF-8 text */
  function parsePattern(mode, text) {
    if (mode === "text") {
      if (!text) return { error: "hvBadPattern" };
      var bytes = utf8Bytes(text);
      if (bytes.length > MAX_PATTERN) return { error: "hvPatternTooLong" };
      return { bytes: bytes };
    }
    /* "50 4B ??" (each part two digits) or "504B??" (written together, in pairs) */
    var parts = String(text || "").replace(/0x/gi, "").split(/[\s,\-]+/).filter(Boolean);
    var pairs = [];
    if (parts.length === 1) {
      if (parts[0].length % 2) return { error: "hvBadPattern" };
      for (var k = 0; k < parts[0].length; k += 2) pairs.push(parts[0].substr(k, 2));
    } else {
      pairs = parts;
    }
    if (!pairs.length) return { error: "hvBadPattern" };
    var out = [], fixed = 0;
    for (var i = 0; i < pairs.length; i++) {
      var pair = pairs[i];
      if (pair === "??") { out.push(null); continue; }
      if (!/^[0-9a-fA-F]{2}$/.test(pair)) return { error: "hvBadPattern" };
      out.push(parseInt(pair, 16));
      fixed++;
    }
    if (!fixed) return { error: "hvBadPattern" };
    if (out.length > MAX_PATTERN) return { error: "hvPatternTooLong" };
    return { bytes: out };
  }

  function utf8Bytes(s) {
    if (window.TextEncoder) return Array.prototype.slice.call(new window.TextEncoder().encode(s));
    return unescape(encodeURIComponent(s)).split("").map(function (c) { return c.charCodeAt(0); });
  }

  /* bytes as text for the clipboard */
  function formatBytes(bytes, style) {
    var parts = [];
    for (var i = 0; i < bytes.length; i++) {
      var h = hex(bytes[i], 2);
      parts.push(style === "c" ? "0x" + h : h);
    }
    return style === "compact" ? parts.join("") : parts.join(style === "c" ? ", " : " ");
  }

  /* first match of the pattern in buf at or after 0 (a null in the pattern matches any byte); -1 when none */
  function indexIn(buf, pat) {
    var m = pat.length, last = buf.length - m;
    for (var i = 0; i <= last; i++) {
      var ok = true;
      for (var j = 0; j < m; j++) {
        var p = pat[j];
        if (p !== null && buf[i + j] !== p) { ok = false; break; }
      }
      if (ok) return i;
    }
    return -1;
  }

  /* the bytes of a blob, with FileReader where Blob.arrayBuffer is missing */
  function readBlob(blob) {
    if (blob.arrayBuffer) return blob.arrayBuffer().then(function (buf) { return new Uint8Array(buf); });
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(new Uint8Array(fr.result)); };
      fr.onerror = function () { reject(new Error("read")); };
      fr.readAsArrayBuffer(blob);
    });
  }

  /* `length` bytes from `start`, fewer at the end of the file */
  function readRange(start, length) {
    var end = Math.min(state.size, start + length);
    if (end <= start || !state.file) return Promise.resolve(new Uint8Array(0));
    return readBlob(state.file.slice(start, end));
  }

  /* the clipboard, with the text-area way as the fallback */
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
      if (ok) resolve(); else reject(new Error("copy"));
    });
  }

  /* ---- selection ---- */

  function selLo() { return state.anchor === null ? null : Math.min(state.anchor, state.end); }
  function selHi() { return state.anchor === null ? null : Math.max(state.anchor, state.end); }

  function paintSelection() {
    if (!state.cells) return;
    var lo = selLo(), hi = selHi(), m = state.match;
    state.cells.forEach(function (pair, off) {
      var sel = lo !== null && off >= lo && off <= hi;
      var mat = !!m && off >= m.start && off < m.start + m.len;
      pair.forEach(function (c) {
        c.classList.toggle("hv-sel", sel);
        c.classList.toggle("hv-match", mat);
      });
    });
  }

  function updateSelLine() {
    var lo = selLo(), hi = selHi();
    $("hvSelLine").textContent = lo === null ? t("hvNoSel") :
      t("hvSelRange", { from: "0x" + hex(lo, state.width), to: "0x" + hex(hi, state.width),
                        n: (hi - lo + 1).toLocaleString(htmlLang()) });
  }

  function fillCopyFields() {
    var lo = selLo(), hi = selHi();
    if (lo === null) return;
    $("hvCopyStart").value = "0x" + hex(lo, state.width);
    $("hvCopyLen").value = String(hi - lo + 1);
  }

  function selectionChanged() {
    paintSelection();
    updateSelLine();
    fillCopyFields();
    updateValues();
  }

  /* ---- the hex page ---- */

  function renderPage() {
    var grid = $("hvGrid");
    grid.textContent = "";
    state.cells = new Map();
    var bytes = state.page, start = state.pageStart;
    for (var r = 0; r < PAGE; r += ROW) {
      var row = make("div", "hv-row");
      row.appendChild(make("span", "hv-off", hex(start + r, state.width)));
      var hexBox = make("span", "hv-hex"), asc = make("span", "hv-ascii");
      for (var c = 0; c < ROW; c++) {
        var i = r + c;
        if (i >= bytes.length) {
          hexBox.appendChild(make("span", "hv-b hv-empty", " "));
          asc.appendChild(make("span", "hv-a", " "));
          continue;
        }
        var off = start + i, b = bytes[i];
        var hc = make("span", "hv-b", hex(b, 2));
        hc.setAttribute("data-o", String(off));
        var ac = make("span", "hv-a", b >= 0x20 && b < 0x7F ? String.fromCharCode(b) : ".");
        ac.setAttribute("data-o", String(off));
        hexBox.appendChild(hc);
        asc.appendChild(ac);
        state.cells.set(off, [hc, ac]);
      }
      row.appendChild(hexBox);
      row.appendChild(asc);
      grid.appendChild(row);
    }
  }

  function updatePageInfo() {
    var last = Math.min(state.size, state.pageStart + (state.page ? state.page.length : 0));
    $("hvPageInfo").textContent = t("hvPageInfo", {
      from: "0x" + hex(state.pageStart, state.width),
      to: last > 0 ? "0x" + hex(last - 1, state.width) : "0x" + hex(0, state.width),
      total: "0x" + hex(state.size, state.width),
      n: state.size.toLocaleString(htmlLang())
    });
  }

  /* shows the page that starts at `start` (moved to a row and inside the file) */
  function showPage(start) {
    var lastRow = alignDown(Math.max(0, state.size - 1), ROW);
    var s = Math.max(0, Math.min(alignDown(Math.max(0, start), ROW), lastRow));
    var token = ++tok.page;
    return readRange(s, PAGE).then(function (bytes) {
      if (token !== tok.page) return;
      state.pageStart = s;
      state.page = bytes;
      renderPage();
      updatePageInfo();
      selectionChanged();
    }, function () {
      if (token !== tok.page) return;
      $("hvGrid").textContent = t("hvReadError");
    });
  }

  /* jumps to an offset: selects `len` bytes there (or one byte) and shows the page with it */
  function goTo(off, len) {
    state.match = len ? { start: off, len: len } : null;
    state.anchor = off;
    state.end = off + Math.max(len, 1) - 1;
    showPage(alignDown(off, ROW));
  }

  /* ---- values at the selected offset ---- */

  function updateValues() {
    var box = $("hvValues");
    var lo = selLo();
    var token = ++tok.value;
    if (lo === null) {
      box.textContent = "";
      box.appendChild(make("p", "gr-note", t("hvNoValueSel")));
      return;
    }
    readRange(lo, 4).then(function (bytes) {
      if (token !== tok.value) return;
      renderValues(bytes, lo);
    }, function () {});
  }

  function renderValues(bytes, off) {
    var box = $("hvValues");
    box.textContent = "";
    var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var little = state.little, lang = htmlLang(), NA = t("hvNeedBytes");
    box.appendChild(make("p", "gr-note", t("hvAt", { offset: "0x" + hex(off, state.width) })));
    function group(title, rows) {
      var g = make("div", "hv-group");
      g.appendChild(make("div", "hv-group-title", title));
      rows.forEach(function (r) {
        var row = make("div", "hv-vrow");
        row.appendChild(make("span", "hv-vlabel", r[0]));
        row.appendChild(make("span", "hv-vvalue", r[1]));
        g.appendChild(row);
      });
      box.appendChild(g);
    }
    function unsignedText(n, digits) { return n.toLocaleString(lang) + "  (0x" + hex(n, digits) + ")"; }
    function floatText(x) { return isFinite(x) ? String(parseFloat(x.toPrecision(7))) : String(x); }
    var n = bytes.length;
    group(t("hvBits8"), [
      [t("hvUnsigned"), n >= 1 ? unsignedText(dv.getUint8(0), 2) : NA],
      [t("hvSigned"), n >= 1 ? String(dv.getInt8(0)) : NA],
      [t("hvBinary"), n >= 1 ? bits8(dv.getUint8(0)) : NA]
    ]);
    group(t("hvBits16"), [
      [t("hvUnsigned"), n >= 2 ? unsignedText(dv.getUint16(0, little), 4) : NA],
      [t("hvSigned"), n >= 2 ? String(dv.getInt16(0, little)) : NA]
    ]);
    group(t("hvBits32"), [
      [t("hvUnsigned"), n >= 4 ? unsignedText(dv.getUint32(0, little), 8) : NA],
      [t("hvSigned"), n >= 4 ? String(dv.getInt32(0, little)) : NA],
      [t("hvFloat"), n >= 4 ? floatText(dv.getFloat32(0, little)) : NA]
    ]);
  }

  function bits8(v) {
    var s = v.toString(2);
    while (s.length < 8) s = "0" + s;
    return s.slice(0, 4) + " " + s.slice(4);
  }

  /* ---- file information, MBR and type ---- */

  function infoStat(label, value, sub) {
    var box = make("div", "ri-stat");
    box.appendChild(make("div", "ri-stat-label", label));
    box.appendChild(make("div", "ri-stat-value", value));
    if (sub) box.appendChild(make("div", "ri-stat-sub", sub));
    return box;
  }

  /* the file type from its first bytes: every matching entry, in table order */
  function identify(head) {
    var out = [];
    SIGS.forEach(function (s) {
      if (matchSig(head, s.at, s.sig) && (!s.also || matchSig(head, s.also.at, s.also.sig))) {
        out.push({ name: s.name, at: s.at });
      }
    });
    if (matchSig(head, 0, "MZ")) {
      var e = head.length >= 0x40 ? le32(head, 0x3C) : -1;
      if (e >= 0 && e + 4 <= head.length && matchSig(head, e, "PE\u0000\u0000")) {
        out.push({ name: "Windows PE executable", at: 0 });
      } else {
        out.push({ name: "DOS/Windows executable (MZ)", at: 0 });
      }
    }
    if (head.length >= SECTOR && head[510] === 0x55 && head[511] === 0xAA) {
      out.push({ name: "MBR boot sector (55 AA)", at: 510 });
    }
    return out;
  }

  function renderInfo(head) {
    var box = $("hvInfoBox");
    box.textContent = "";
    var size = state.size, lang = htmlLang();
    box.appendChild(infoStat(t("hvName"), state.file.name));
    box.appendChild(infoStat(t("hvSize"), humanSize(size), "0x" + hex(size, state.width) + " " + t("hvBytes")));
    var sectors = Math.floor(size / SECTOR), rest = size % SECTOR;
    box.appendChild(infoStat(t("hvSectors"), sectors.toLocaleString(lang),
      rest ? t("hvPartialSector", { n: rest }) : t("hvSectorSize")));
    var list = $("hvIdent");
    list.textContent = "";
    var found = identify(head);
    if (!found.length) {
      list.appendChild(make("li", "ri-legend-item", t("hvUnknown")));
    }
    found.forEach(function (f) {
      var li = make("li", "ri-legend-item", f.name);
      if (f.at) li.appendChild(make("span", "ri-legend-pct", t("hvAtOffset", { offset: "0x" + hex(f.at, 4) })));
      list.appendChild(li);
    });
  }

  function renderMbr(head) {
    var box = $("hvMbrBox");
    box.textContent = "";
    if (head.length < SECTOR) { box.appendChild(make("p", "gr-note", t("hvMbrShort"))); return; }
    var mbr = head.subarray(0, SECTOR);
    var sigOk = mbr[510] === 0x55 && mbr[511] === 0xAA;
    box.appendChild(infoStat(t("hvBootSig"),
      sigOk ? t("hvBootSigYes") : t("hvBootSigNo", { value: hex(mbr[510], 2) + " " + hex(mbr[511], 2) }),
      t("hvBootSigPlace")));

    var table = make("table", "hv-table");
    var head1 = make("tr");
    [t("hvColNo"), t("hvColBoot"), t("hvColType"), t("hvStartLba"), t("hvStartOffset"),
     t("hvSectorsCount"), t("hvSize"), ""].forEach(function (h) { head1.appendChild(make("th", null, h)); });
    table.appendChild(make("thead")).appendChild(head1);
    var body = make("tbody");
    var protective = false;
    for (var i = 0; i < 4; i++) {
      var o = 446 + i * 16;
      var status = mbr[o], type = mbr[o + 4], lba = le32(mbr, o + 8), count = le32(mbr, o + 12);
      var empty = type === 0 && count === 0;
      if (type === 0xEE) protective = true;
      var tr = make("tr", empty ? "hv-dim" : null);
      tr.appendChild(make("td", null, String(i + 1)));
      tr.appendChild(make("td", null, status === 0x80 ? t("hvYes") :
        status === 0 ? "—" : t("hvBadStatus", { value: "0x" + hex(status, 2) })));
      tr.appendChild(make("td", null, type === 0 ? t("hvEmptySlot") :
        "0x" + hex(type, 2) + " " + (PART_TYPES[type] || t("hvUnknownType"))));
      tr.appendChild(make("td", null, empty ? "—" : lba.toLocaleString(htmlLang()) + " (0x" + hex(lba, 4) + ")"));
      tr.appendChild(make("td", null, empty ? "—" : "0x" + hex(lba * SECTOR, 8)));
      tr.appendChild(make("td", null, empty ? "—" : count.toLocaleString(htmlLang())));
      tr.appendChild(make("td", null, empty ? "—" : humanSize(count * SECTOR)));
      var tdGo = make("td");
      if (!empty && lba * SECTOR < state.size) {
        var go = make("button", "btn", t("hvGo"));
        go.type = "button";
        go.addEventListener("click", (function (start) { return function () { goTo(start, 0); }; })(lba * SECTOR));
        tdGo.appendChild(go);
      } else if (!empty) {
        tdGo.appendChild(make("span", "gr-note", t("hvOutside")));
      }
      tr.appendChild(tdGo);
      body.appendChild(tr);
    }
    table.appendChild(body);
    var scroll = make("div", "hv-scroll");
    scroll.appendChild(table);
    box.appendChild(scroll);

    if (protective) box.appendChild(make("p", "gr-note", t("hvGptProtective")));
    if (head.length >= SECTOR + 8 && String.fromCharCode.apply(null, head.subarray(SECTOR, SECTOR + 8)) === "EFI PART") {
      box.appendChild(make("p", "gr-note", t("hvGptHeader")));
    }
    box.appendChild(make("p", "gr-note", t("hvMbrNote")));
  }

  /* ---- search ---- */

  function setSearchMsg(text, isError) {
    var m = $("hvSearchMsg");
    m.textContent = text;
    m.className = "gr-status" + (isError ? " gr-error" : "");
  }

  function setSearching(on) {
    $("hvFindNext").disabled = on;
    $("hvFindFirst").disabled = on;
    $("hvStop").disabled = !on;
  }

  /* reads the file in chunks from `from`; resolves the offset of the first match, -1 when there is none, -2 when a
     newer search or a stop replaced this one. Each chunk keeps the pattern's length as overlap, so no match is missed. */
  function findFrom(pat, from, id) {
    var pos = from, size = state.size, m = pat.length;
    function step() {
      if (id !== tok.search) return Promise.resolve(-2);
      if (pos + m > size) return Promise.resolve(-1);
      var end = Math.min(size, pos + CHUNK + m - 1);
      return readBlob(state.file.slice(pos, end)).then(function (buf) {
        if (id !== tok.search) return -2;
        var at = indexIn(buf, pat);
        if (at >= 0) return pos + at;
        pos += CHUNK;
        var pct = Math.min(100, Math.floor(pos * 100 / Math.max(1, size)));
        setSearchMsg(t("hvSearching", { p: String(pct) }));
        return new Promise(function (r) { setTimeout(r, 0); }).then(step);
      });
    }
    return step();
  }

  function runSearch(from) {
    if (!state.file) return;
    /* the newest request wins: a search still running is dropped, so its late answer cannot overwrite this one */
    var id = ++tok.search;
    setSearching(false);
    var pat = parsePattern($("hvMode").value, $("hvPattern").value);
    if (pat.error) { setSearchMsg(t(pat.error), true); return; }
    setSearching(true);
    setSearchMsg(t("hvSearching", { p: "0" }));
    findFrom(pat.bytes, from, id).then(function (at) {
      if (id !== tok.search) return;
      setSearching(false);
      if (at < 0) { state.lastMatch = null; setSearchMsg(t("hvNotFound"), true); return; }
      state.lastMatch = at;
      setSearchMsg(t("hvFound", { offset: "0x" + hex(at, state.width), n: String(pat.bytes.length) }));
      goTo(at, pat.bytes.length);
    }, function () {
      if (id !== tok.search) return;
      setSearching(false);
      setSearchMsg(t("hvReadError"), true);
    });
  }

  function stopSearch() {
    tok.search++;
    setSearching(false);
    setSearchMsg(t("hvStopped"));
  }

  /* ---- copy ---- */

  function setCopyMsg(text, isError) {
    var m = $("hvCopyMsg");
    m.textContent = text;
    m.className = "gr-status" + (isError ? " gr-error" : "");
  }

  function copyRange(style) {
    if (!state.file) return;
    var start = parseOffset($("hvCopyStart").value);
    var len = parseInt($("hvCopyLen").value, 10);
    if (start === null || start >= state.size || !(len >= 1)) { setCopyMsg(t("hvCopyBadRange"), true); return; }
    len = Math.min(len, state.size - start);
    if (len > MAX_COPY) { setCopyMsg(t("hvCopyTooBig"), true); return; }
    readRange(start, len).then(function (bytes) {
      var text = formatBytes(bytes, style);
      return copyText(text).then(function () {
        setCopyMsg(t("hvCopyDone", { n: bytes.length.toLocaleString(htmlLang()) }), false);
      }, function () {
        setCopyMsg(t("hvCopyFail"), true);
      });
    }, function () {
      setCopyMsg(t("hvReadError"), true);
    });
  }

  /* ---- opening a file ---- */

  function resetViews() {
    $("hvGrid").textContent = "";
    $("hvValues").textContent = "";
    $("hvSearchMsg").textContent = "";
    $("hvCopyMsg").textContent = "";
    setSearching(false);
    updateSelLine();
  }

  function openFile(file) {
    if (!file) return;
    var token = ++tok.open;
    state = newState();
    state.file = file;
    state.size = file.size;
    state.width = Math.max(8, hex(Math.max(0, file.size - 1)).length);
    $("hvNoFile").hidden = true;
    $("hvBody").hidden = false;
    resetViews();
    tok.search++;
    if (!file.size) {
      $("hvInfoBox").textContent = "";
      $("hvInfoBox").appendChild(make("p", "gr-note", t("hvEmpty")));
      $("hvIdent").textContent = "";
      $("hvMbrBox").textContent = "";
      $("hvGrid").textContent = "";
      return;
    }
    readRange(0, Math.min(file.size, HEAD)).then(function (head) {
      if (token !== tok.open) return;
      renderInfo(head);
      renderMbr(head);
    }, function () {
      if (token !== tok.open) return;
      $("hvInfoBox").textContent = "";
      $("hvInfoBox").appendChild(make("p", "gr-note", t("hvReadError")));
    });
    showPage(0);
  }

  /* ---- start-up ---- */

  function init() {
    if (!$("hvFile")) return;
    var file = $("hvFile"), drop = $("hvDrop"), grid = $("hvGrid");
    file.addEventListener("change", function () { openFile(file.files && file.files[0]); });
    drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("hv-over"); });
    drop.addEventListener("dragleave", function () { drop.classList.remove("hv-over"); });
    drop.addEventListener("drop", function (e) {
      e.preventDefault();
      drop.classList.remove("hv-over");
      openFile(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]);
    });

    $("hvGoOffset").addEventListener("click", function () {
      if (!state.file) return;
      var off = parseOffset($("hvOffset").value);
      if (off === null || off >= state.size) { $("hvOffMsg").textContent = t("hvBadOffset"); return; }
      $("hvOffMsg").textContent = "";
      goTo(off, 0);
    });
    $("hvOffset").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); $("hvGoOffset").click(); } });
    $("hvPrev").addEventListener("click", function () { if (state.file) showPage(state.pageStart - PAGE); });
    $("hvNext").addEventListener("click", function () { if (state.file) showPage(state.pageStart + PAGE); });

    grid.addEventListener("mousedown", function (e) {
      var c = e.target.closest && e.target.closest("[data-o]");
      if (!c) return;
      e.preventDefault();
      var off = Number(c.getAttribute("data-o"));
      if (e.shiftKey && state.anchor !== null) state.end = off;
      else { state.anchor = off; state.end = off; }
      state.dragging = true;
      selectionChanged();
    });
    grid.addEventListener("mouseover", function (e) {
      if (!state.dragging) return;
      var c = e.target.closest && e.target.closest("[data-o]");
      if (!c) return;
      state.end = Number(c.getAttribute("data-o"));
      selectionChanged();
    });
    document.addEventListener("mouseup", function () { state.dragging = false; });

    var radios = document.querySelectorAll("input[name='hvEndian']");
    Array.prototype.forEach.call(radios, function (r) {
      r.addEventListener("change", function () {
        if (!r.checked) return;
        state.little = r.value === "little";
        updateValues();
      });
    });

    $("hvFindNext").addEventListener("click", function () {
      runSearch(state.lastMatch !== null ? state.lastMatch + 1 : (selLo() !== null ? selLo() : 0));
    });
    $("hvFindFirst").addEventListener("click", function () { state.lastMatch = null; runSearch(0); });
    $("hvStop").addEventListener("click", stopSearch);
    $("hvPattern").addEventListener("input", function () { state.lastMatch = null; });
    $("hvMode").addEventListener("change", function () { state.lastMatch = null; });
    $("hvPattern").addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); $("hvFindNext").click(); }
    });

    $("hvCopySpaced").addEventListener("click", function () { copyRange("spaced"); });
    $("hvCopyCompact").addEventListener("click", function () { copyRange("compact"); });
    $("hvCopyC").addEventListener("click", function () { copyRange("c"); });
  }

  Site.hexViewer = { init: init, parsePattern: parsePattern, parseOffset: parseOffset, formatBytes: formatBytes,
                     identify: identify, indexIn: indexIn };
})();
