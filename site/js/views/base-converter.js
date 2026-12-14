/* Utility view: Base Converter. One number, every form at once:
   - binary, octal, decimal and hexadecimal (the whole value, with a minus sign when it is negative);
   - ASCII: the bytes of the value, most significant first. Printable characters are shown as they are, the others
     as ·; a single control character is named (LF, NUL ...). A negative value has no ASCII form;
   - 8, 16, 32 and 64 bits: unsigned, signed, hexadecimal, binary, and two's complement (the bits inverted and 1
     added, which is the negative of the value within that width). A value that does not fit a width shows its low
     bits, the way a C cast does, and the card says so.
   Input: auto mode reads the prefixes 0x, 0o and 0b, a plain number as decimal, and text in single quotes as ASCII
   ('A' is 65). Binary, octal, decimal, hexadecimal and ASCII can also be chosen. Spaces, underscores and commas are
   ignored. The range is 64 bits, from -2^63 to 2^64-1. Every calculation is exact (BigInt).
   Click a value to copy it. Nothing is sent to a server.
   Texts: site/js/data/i18n (<lang>.js and <lang>-tools.js) (the bc* keys). A language without them falls back to Korean, then English. */
(function () {
  var Site = window.Site;
  var HAS_BIGINT = typeof BigInt === "function";
  var WIDTHS = [8, 16, 32, 64];
  var MAX_ASCII = 8;                                    /* 8 bytes make 64 bits */
  var MODE_BASE = { bin: 2, oct: 8, dec: 10, hex: 16 };
  var PREFIX = { 2: "0b", 8: "0o", 10: "", 16: "0x" };
  var DIGITS = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^[0-9]+$/, 16: /^[0-9a-fA-F]+$/ };
  var BAD = { 2: "bcBadBin", 8: "bcBadOct", 10: "bcBadDec", 16: "bcBadHex" };
  /* the names of the ASCII control characters 0 to 31 (127 is DEL) */
  var CONTROL = ["NUL", "SOH", "STX", "ETX", "EOT", "ENQ", "ACK", "BEL", "BS", "HT", "LF", "VT", "FF", "CR", "SO", "SI",
                 "DLE", "DC1", "DC2", "DC3", "DC4", "NAK", "SYN", "ETB", "CAN", "EM", "SUB", "ESC", "FS", "GS", "RS", "US"];

  /* BigInt constants; they exist only when the browser has BigInt */
  var ZERO = HAS_BIGINT ? BigInt(0) : null;
  var ONE = HAS_BIGINT ? BigInt(1) : null;
  var EIGHT = HAS_BIGINT ? BigInt(8) : null;
  var MIN64 = HAS_BIGINT ? -(BigInt(1) << BigInt(63)) : null;
  var MAX64 = HAS_BIGINT ? (BigInt(1) << BigInt(64)) - BigInt(1) : null;

  var els = {};
  var lastRaw = null, lastMode = null;   /* the input the output was built from, for a language change */

  var $ = function (id) { return document.getElementById(id); };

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

  function pad(s, n) {
    while (s.length < n) s = "0" + s;
    return s;
  }

  /* binary digits in groups of four, for reading only (the copied value has no spaces) */
  function group4(s) {
    return s.replace(/(.{4})(?=.)/g, "$1 ");
  }

  /* ---- input ---- */

  /* the text as an integer: { value }, or { idle: true } for an empty box, or { error: a message key } */
  function parseNumber(raw, mode) {
    if (mode === "ascii") return parseAscii(String(raw || ""));
    var text = String(raw || "").trim();
    if (mode === "auto" && text.length >= 2 && text.charAt(0) === "'" && text.charAt(text.length - 1) === "'") {
      return parseAscii(text.slice(1, -1));
    }
    var s = text.replace(/[\s_,]/g, "");
    if (!s) return { idle: true };
    var neg = s.charAt(0) === "-";
    if (neg || s.charAt(0) === "+") s = s.slice(1);
    var base = 10;
    if (mode === "auto") {
      var m = /^0([xob])/i.exec(s);
      if (m) {
        base = { x: 16, o: 8, b: 2 }[m[1].toLowerCase()];
        s = s.slice(2);
      }
    } else {
      base = MODE_BASE[mode] || 10;
      if (base !== 10 && s.slice(0, 2).toLowerCase() === PREFIX[base]) s = s.slice(2);
    }
    if (!DIGITS[base].test(s)) return { error: mode === "auto" ? "bcBadAuto" : BAD[base] };
    var value = BigInt(PREFIX[base] + s);
    if (neg) value = -value;
    if (value < MIN64 || value > MAX64) return { error: "bcRange" };
    return { value: value };
  }

  /* text as bytes, most significant first: 'A' is 65, 'AB' is 0x4142 */
  function parseAscii(text) {
    if (!text) return { idle: true };
    if (text.length > MAX_ASCII) return { error: "bcAsciiLong" };
    var value = ZERO;
    for (var i = 0; i < text.length; i++) {
      var code = text.charCodeAt(i);
      if (code > 127) return { error: "bcAsciiChar" };
      value = (value << EIGHT) | BigInt(code);
    }
    return { value: value };
  }

  /* ---- conversion ---- */

  /* the bytes of a value (at least one), most significant first, as text; control is the name of a single control byte */
  function asciiOf(value) {
    var bytes = Math.max(1, Math.ceil(value.toString(2).length / 8));
    var text = "", single = null;
    for (var i = bytes - 1; i >= 0; i--) {
      var b = Number((value >> BigInt(8 * i)) & BigInt(255));
      text += b >= 32 && b <= 126 ? String.fromCharCode(b) : "·";
      if (bytes === 1) single = b;
    }
    var control = null;
    if (single !== null && (single < 32 || single === 127)) control = single === 127 ? "DEL" : CONTROL[single];
    return { text: text, control: control };
  }

  /* the value in a width of w bits. pat is the low w bits (the value itself when it fits), and the two's complement
     is the negative of pat within w bits: (2^w - pat) mod 2^w */
  function fixedWidth(value, w) {
    var mod = ONE << BigInt(w);
    var half = mod >> ONE;
    var pat = ((value % mod) + mod) % mod;
    var twos = (mod - pat) % mod;
    return {
      w: w,
      fits: value >= -half && value < mod,
      unsigned: pat.toString(10),
      signed: (pat >= half ? pat - mod : pat).toString(10),
      hex: "0x" + pad(pat.toString(16).toUpperCase(), w / 4),
      bin: pad(pat.toString(2), w),
      twosBin: pad(twos.toString(2), w),
      twosDec: (twos >= half ? twos - mod : twos).toString(10)
    };
  }

  /* every form of one value */
  function describe(value) {
    var neg = value < ZERO;
    var abs = neg ? -value : value;
    var sign = neg ? "-" : "";
    var widths = WIDTHS.map(function (w) { return fixedWidth(value, w); });
    return {
      bin: sign + abs.toString(2),
      oct: sign + abs.toString(8),
      dec: value.toString(10),
      hex: sign + "0x" + abs.toString(16).toUpperCase(),
      ascii: neg ? null : asciiOf(value),
      widths: widths
    };
  }

  /* ---- output ---- */

  function setMsg(text, isError) {
    els.msg.textContent = text;
    els.msg.className = "bc-msg" + (isError ? " bc-error" : "");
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

  function copyValue(text) {
    copyText(text).then(function () {
      setMsg(t("bcCopied", { v: text }), false);
    }, function () {
      setMsg(t("bcCopyFail"), true);
    });
  }

  /* a label and its value. A value is a button that copies the plain value; sub is a short note after it */
  function row(label, shown, copy, sub) {
    var r = el("div", "bc-row");
    r.appendChild(el("span", "bc-label", label));
    if (copy == null) {
      r.appendChild(el("span", "bc-none", shown));
    } else {
      var b = el("button", "bc-val", shown);
      b.type = "button";
      b.addEventListener("click", function () { copyValue(copy); });
      r.appendChild(b);
    }
    if (sub) r.appendChild(el("span", "bc-sub", sub));
    return r;
  }

  function widthCard(f) {
    var card = el("div", "bc-card");
    card.appendChild(el("h4", "bc-card-title", f.w + "-bit"));
    if (!f.fits) card.appendChild(el("p", "bc-flag", t("bcTruncated", { n: String(f.w) })));
    card.appendChild(row(t("bcRowUnsigned"), f.unsigned, f.unsigned));
    card.appendChild(row(t("bcRowSigned"), f.signed, f.signed));
    card.appendChild(row(t("bcRowHex"), f.hex, f.hex));
    card.appendChild(row(t("bcRowBin"), group4(f.bin), f.bin));
    card.appendChild(row(t("bcRowTwos"), group4(f.twosBin), f.twosBin, "= " + f.twosDec));
    return card;
  }

  function buildResult(d) {
    var frag = document.createDocumentFragment();
    frag.appendChild(el("p", "gr-note", t("bcCopyHint")));

    frag.appendChild(el("h3", "ri-h", t("bcSecBases")));
    var rows = el("div", "bc-rows");
    rows.appendChild(row(t("bcRowBin"), d.bin, d.bin));
    rows.appendChild(row(t("bcRowOct"), d.oct, d.oct));
    rows.appendChild(row(t("bcRowDec"), d.dec, d.dec));
    rows.appendChild(row(t("bcRowHex"), d.hex, d.hex));
    if (d.ascii) rows.appendChild(row(t("bcRowAscii"), "\"" + d.ascii.text + "\"", d.ascii.text));
    else rows.appendChild(row(t("bcRowAscii"), t("bcNoAscii"), null));
    frag.appendChild(rows);
    if (d.ascii) {
      frag.appendChild(el("p", "gr-note", t("bcAsciiNote")));
      if (d.ascii.control) frag.appendChild(el("p", "gr-note", t("bcControl", { name: d.ascii.control })));
    }

    frag.appendChild(el("h3", "ri-h", t("bcSecFixed")));
    var cards = el("div", "bc-cards");
    d.widths.forEach(function (f) { cards.appendChild(widthCard(f)); });
    frag.appendChild(cards);
    frag.appendChild(el("p", "gr-note", t("bcTwosNote")));
    return frag;
  }

  /* convert the input and show every form, or the message that says why it cannot */
  function show(raw, mode) {
    lastRaw = raw;
    lastMode = mode;
    var r = parseNumber(raw, mode);
    els.out.textContent = "";
    if (r.idle) { setMsg(t("bcIdle"), false); return; }
    if (r.error) { setMsg(t(r.error), true); return; }
    setMsg("", false);
    els.out.appendChild(buildResult(describe(r.value)));
  }

  function update() {
    show(els.input.value, els.mode.value);
  }

  /* started once by main.js */
  function init() {
    els.input = $("bcInput");
    if (!els.input) return;
    els.mode = $("bcMode");
    els.msg = $("bcMsg");
    els.out = $("bcOut");
    if (!HAS_BIGINT) {
      els.input.disabled = true;
      els.mode.disabled = true;
      setMsg(t("bcNoBigInt"), true);
      return;
    }
    els.input.addEventListener("input", update);
    els.mode.addEventListener("change", update);
    document.querySelectorAll("#baseConverter [data-ex]").forEach(function (b) {
      b.addEventListener("click", function () {
        els.input.value = b.getAttribute("data-ex");
        els.mode.value = "auto";
        update();
      });
    });
    update();
  }

  /* the output is built in code, so a language change writes it again */
  function refresh() {
    if (!els.input || lastRaw === null) return;
    show(lastRaw, lastMode);
  }

  Site.baseConverter = { init: init, refresh: refresh, parseNumber: parseNumber, describe: describe, fixedWidth: fixedWidth };
})();
