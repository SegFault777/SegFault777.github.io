/* Zip files for themes, read and written in the browser with no library.
   readZip(bytes) → Promise of { entries: [{ path, data }], skipped: [names] }. Stored and deflated entries are read
   (deflate with the browser's DecompressionStream). Each file is checked against its CRC-32, so a damaged zip is
   refused. Names that would leave the theme ("../x", "/x", "C:/x") and system files (__MACOSX, .DS_Store) are skipped.
   writeZip(entries) → Uint8Array: stored entries with UTF-8 names, which any zip tool opens.
   safePath(name) → a clean relative path, or null.
   Limits: 500 files and 30 MB unpacked. Zip64 and encrypted files are refused with a message.
   Used by: site/js/core/theme-model.js (import) and site/js/views/theme-playground.js (export). */
(function () {
  var Site = (window.Site = window.Site || {});
  var MAX_ENTRIES = 500;
  var MAX_BYTES = 30 * 1024 * 1024;

  var CRC_TABLE = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

  /* a zip name as a path inside the theme, or null when it would point outside it */
  function safePath(name) {
    var p = String(name).replace(/\\/g, "/");
    if (p.charAt(0) === "/" || /^[A-Za-z]:/.test(p) || p.indexOf("\u0000") !== -1) return null;
    var parts = [];
    var segs = p.split("/");
    for (var i = 0; i < segs.length; i++) {
      if (segs[i] === "" || segs[i] === ".") continue;
      if (segs[i] === "..") return null;
      parts.push(segs[i]);
    }
    return parts.length ? parts.join("/") : null;
  }

  function inflate(raw) {
    var stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(stream).arrayBuffer().then(function (buf) { return new Uint8Array(buf); });
  }

  async function readData(b, local, method, csize) {
    if (local + 30 > b.length || u32(b, local) !== 0x04034b50) throw new Error("a file header is damaged");
    var start = local + 30 + u16(b, local + 26) + u16(b, local + 28);
    if (start + csize > b.length) throw new Error("a file is cut short");
    var raw = b.subarray(start, start + csize);
    if (method === 0) return raw;
    if (method === 8) return inflate(raw);
    throw new Error("unsupported compression (method " + method + ")");
  }

  /* bytes → { entries, skipped }. The central directory gives the sizes and offsets, so data descriptors are fine. */
  async function readZip(bytes) {
    var b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var eocd = -1;
    for (var i = b.length - 22; i >= 0 && i >= b.length - 22 - 65535; i--) {
      if (u32(b, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("not a zip file");
    var count = u16(b, eocd + 10), cdOffset = u32(b, eocd + 16);
    if (count === 0xFFFF || cdOffset === 0xFFFFFFFF) throw new Error("zip64 files are not supported");
    if (count > MAX_ENTRIES) throw new Error("more than 500 files");
    var entries = [], skipped = [], total = 0, p = cdOffset;
    for (var n = 0; n < count; n++) {
      if (p + 46 > b.length || u32(b, p) !== 0x02014b50) throw new Error("the zip directory is damaged");
      var flags = u16(b, p + 8), method = u16(b, p + 10), crc = u32(b, p + 16);
      var csize = u32(b, p + 20), usize = u32(b, p + 24);
      var nlen = u16(b, p + 28), xlen = u16(b, p + 30), clen = u16(b, p + 32);
      var local = u32(b, p + 42);
      var name = new TextDecoder("utf-8").decode(b.subarray(p + 46, p + 46 + nlen));
      p += 46 + nlen + xlen + clen;
      if (name.slice(-1) === "/") continue;   /* a folder */
      if (flags & 1) throw new Error("encrypted files are not supported (" + name + ")");
      total += usize;
      if (total > MAX_BYTES) throw new Error("the files are more than 30 MB unpacked");
      var path = safePath(name);
      if (!path || /(^|\/)__MACOSX\//.test(name) || /(^|\/)\.DS_Store$/.test(name)) { skipped.push(name); continue; }
      var data = await readData(b, local, method, csize);
      if (data.length !== usize || crc32(data) !== crc) throw new Error("damaged file: " + name);
      entries.push({ path: path, data: data });
    }
    return { entries: entries, skipped: skipped };
  }

  function dosStamp(now) {
    var time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
    var date = ((Math.max(now.getFullYear(), 1980) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    return { time: time, date: date };
  }

  /* entries [{ path, data: Uint8Array }] → zip bytes */
  function writeZip(entries) {
    var enc = new TextEncoder(), stamp = dosStamp(new Date());
    var locals = [], centrals = [], offset = 0;
    entries.forEach(function (e) {
      var name = enc.encode(e.path), data = e.data, crc = crc32(data);
      var head = new Uint8Array(30 + name.length), hv = new DataView(head.buffer);
      hv.setUint32(0, 0x04034b50, true); hv.setUint16(4, 20, true); hv.setUint16(6, 0x0800, true);
      hv.setUint16(8, 0, true); hv.setUint16(10, stamp.time, true); hv.setUint16(12, stamp.date, true);
      hv.setUint32(14, crc, true); hv.setUint32(18, data.length, true); hv.setUint32(22, data.length, true);
      hv.setUint16(26, name.length, true); hv.setUint16(28, 0, true);
      head.set(name, 30);
      var cen = new Uint8Array(46 + name.length), cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true); cv.setUint16(12, stamp.time, true); cv.setUint16(14, stamp.date, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint32(42, offset, true);
      cen.set(name, 46);
      locals.push(head, data);
      centrals.push(cen);
      offset += head.length + data.length;
    });
    var cdSize = centrals.reduce(function (s, c) { return s + c.length; }, 0);
    var end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
    var out = new Uint8Array(offset + cdSize + 22), pos = 0;
    locals.concat(centrals, [end]).forEach(function (part) { out.set(part, pos); pos += part.length; });
    return out;
  }

  /* the text of UTF-8 bytes, or null when they are not UTF-8 text */
  function toText(bytes) {
    try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch (e) { return null; }
  }

  Site.themeZip = { readZip: readZip, writeZip: writeZip, safePath: safePath, crc32: crc32, toText: toText,
                    MAX_ENTRIES: MAX_ENTRIES, MAX_BYTES: MAX_BYTES };
})();
