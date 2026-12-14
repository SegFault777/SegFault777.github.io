/* Utility view: Mini AI. A chat with one model of six providers (Gemini, Claude, GPT, Grok, DeepSeek, Qwen), made with
   the person's own API key: pick the provider and the model, set the run settings (thinking level, temperature, output
   length, system instructions), type, and each reply shows the tokens the provider counted.
   - The request goes from this page straight to the provider. Claude and Gemini allow that from a browser; the others
     often do not (CORS), so Advanced has a proxy address: a server the person runs, to which the provider address is
     appended. Nothing goes to any other server.
   - The keys are kept in this browser's localStorage, and each is sent only to its own provider.
   - The conversation lives in the page; leaving the page clears it. The count before sending is an estimate.
   Texts: site/js/data/i18n (<lang>.js and <lang>-tools.js) (the ma* keys). A language without them falls back to Korean, then English. */
(function () {
  var Site = window.Site;
  var TIMEOUT_MS = 120000;
  var MAX_OUTPUT = 65536;
  var SETTINGS_KEY = "mini-ai-settings", KEYS_KEY = "mini-ai-keys";
  var DEFAULTS = { provider: "gemini", model: "gemini-4-hydrogen", thinking: "default", system: "", temperature: 1, maxTokens: 8192, proxy: "" };

  /* the providers: the model ids the docs name (any other id can be typed in), the thinking levels each takes, and
     whether a browser can call the provider directly ("yes", "proxy" when it often cannot, "unknown" when not confirmed) */
  var PROVIDERS = [
    { id: "gemini", name: "Gemini API", direct: "yes", models: ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.5-flash"],
      levels: ["default", "low", "medium", "high", "xhigh"] },
    { id: "claude", name: "Claude API", direct: "yes", models: ["claude-fable-5-2", "claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"],
      levels: ["default", "low", "medium", "high"] },
    { id: "gpt", name: "GPT (OpenAI)", direct: "proxy", models: ["gpt-6-luna", "gpt-5.6-luna", "gpt-5.6-sol", "gpt-5.6-terra"],
      levels: ["default", "none", "low", "medium", "high"] },
    { id: "xai", name: "xAI (Grok)", direct: "unknown", models: ["grok-4.5", "grok-4.6"],
      levels: ["default", "low", "medium", "high"] },
    { id: "deepseek", name: "DeepSeek", direct: "unknown", models: ["deepseek-v4-flash", "deepseek-v4-pro"],
      levels: ["default", "off", "high", "max"] },
    { id: "qwen", name: "Qwen (DashScope)", direct: "unknown", models: ["qwen3.8-max", "qwen3.7-max-preview", "qwen-plus", "qwen-flash"],
      levels: ["default", "off", "on"] }
  ];
  var ENDPOINT = {
    gemini: "https://generativelanguage.googleapis.com/v1beta/models/",   /* + model + ":generateContent" */
    claude: "https://api.anthropic.com/v1/messages",
    gpt: "https://api.openai.com/v1/chat/completions",
    xai: "https://api.x.ai/v1/chat/completions",
    deepseek: "https://api.deepseek.com/chat/completions",
    qwen: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions"
  };
  var LEVEL_KEY = { default: "maLevelDefault", none: "maLevelNone", off: "maLevelOff", on: "maLevelOn", minimal: "maLevelMinimal",
                    low: "maLevelLow", medium: "maLevelMedium", high: "maLevelHigh", xhigh: "maLevelXhigh", max: "maLevelMax" };

  var $ = function (id) { return document.getElementById(id); };
  var els = {};
  var settings = null;
  var keys = {};
  var state = {
    messages: [],          /* { role: "user" | "assistant", text, thinking, usage, truncated, ms, provider, model } */
    busy: false, ctl: null, stopped: false,
    status: null           /* the message line: { key, vars, error } */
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

  function provider(id) {
    for (var i = 0; i < PROVIDERS.length; i++) if (PROVIDERS[i].id === (id || settings.provider)) return PROVIDERS[i];
    return PROVIDERS[0];
  }

  function fmt(n) { return Number(n).toLocaleString("en-US"); }

  /* ---- storage (this browser only) ---- */

  function load() {
    settings = Object.assign({}, DEFAULTS);
    try {
      var s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
      if (s && typeof s === "object") Object.keys(DEFAULTS).forEach(function (k) { if (s[k] !== undefined) settings[k] = s[k]; });
    } catch (e) {}
    try {
      var k = JSON.parse(localStorage.getItem(KEYS_KEY) || "{}");
      if (k && typeof k === "object") keys = k;
    } catch (e) {}
    var p = provider(settings.provider);
    settings.provider = p.id;
    if (!settings.model) settings.model = p.models[0] || "";
    if (p.levels.indexOf(settings.thinking) < 0) settings.thinking = "default";
  }

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  function saveKeys() {
    try { localStorage.setItem(KEYS_KEY, JSON.stringify(keys)); } catch (e) {}
  }

  /* ---- the requests ---- */

  /* whether the temperature is sent with this thinking level: some providers refuse it while they think */
  function temperatureSent(p, level) {
    if (p.id === "claude" || p.id === "xai") return level === "default";
    if (p.id === "gpt") return level === "none";
    if (p.id === "deepseek") return level !== "high" && level !== "max";
    return true;
  }

  /* the request of each provider: its address, its headers and its body. history is the chat so far, ending with the new message */
  function buildRequest(p, model, key, s, history) {
    var level = s.thinking;
    var sendTemp = temperatureSent(p, level);
    if (p.id === "gemini") {
      var gen = { maxOutputTokens: s.maxTokens };
      if (sendTemp) gen.temperature = s.temperature;
      if (level !== "default") gen.thinkingConfig = { thinkingLevel: level.toUpperCase() };
      var gb = {
        contents: history.map(function (m) { return { role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.text }] }; }),
        generationConfig: gen
      };
      if (s.system) gb.systemInstruction = { parts: [{ text: s.system }] };
      return {
        url: ENDPOINT.gemini + encodeURIComponent(model) + ":generateContent",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: gb
      };
    }
    if (p.id === "claude") {
      var cb = { model: model, max_tokens: s.maxTokens, messages: history.map(function (m) { return { role: m.role, content: m.text }; }) };
      if (s.system) cb.system = s.system;
      if (level !== "default") { cb.thinking = { type: "adaptive" }; cb.output_config = { effort: level }; }
      if (sendTemp) cb.temperature = Math.min(1, Math.max(0, s.temperature));
      return {
        url: ENDPOINT.claude,
        headers: {
          "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true"
        },
        body: cb
      };
    }
    /* the Chat Completions format: GPT, Grok, DeepSeek and Qwen each have their own thinking switch */
    var msgs = s.system ? [{ role: "system", content: s.system }] : [];
    history.forEach(function (m) { msgs.push({ role: m.role, content: m.text }); });
    var ob = { model: model, messages: msgs };
    if (p.id === "gpt") {
      ob.max_completion_tokens = s.maxTokens;
      if (level !== "default") ob.reasoning_effort = level;
    } else {
      ob.max_tokens = s.maxTokens;
    }
    if (p.id === "xai" && level !== "default") ob.reasoning_effort = level;
    if (p.id === "deepseek") {
      if (level === "off") ob.thinking = { type: "disabled" };
      else if (level !== "default") { ob.thinking = { type: "enabled" }; ob.reasoning_effort = level; }
    }
    if (p.id === "qwen" && level !== "default") ob.enable_thinking = level === "on";
    if (sendTemp) ob.temperature = s.temperature;
    return { url: ENDPOINT[p.id], headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key }, body: ob };
  }

  /* the text, the thinking, the token counts and whether the reply was cut off, from each provider's answer */
  function parseResponse(p, data) {
    var out = { text: "", thinking: "", usage: null, truncated: false };
    if (p.id === "gemini") {
      var cand = (data.candidates && data.candidates[0]) || {};
      ((cand.content && cand.content.parts) || []).forEach(function (part) {
        if (part.thought) out.thinking += part.text || "";
        else out.text += part.text || "";
      });
      var u = data.usageMetadata || {};
      out.usage = { input: u.promptTokenCount, output: u.candidatesTokenCount, thinking: u.thoughtsTokenCount, total: u.totalTokenCount };
      out.truncated = cand.finishReason === "MAX_TOKENS";
    } else if (p.id === "claude") {
      (data.content || []).forEach(function (b) {
        if (b.type === "text") out.text += b.text || "";
        else if (b.type === "thinking") out.thinking += b.thinking || "";
      });
      var cu = data.usage || {};
      out.usage = { input: cu.input_tokens, output: cu.output_tokens, total: (cu.input_tokens || 0) + (cu.output_tokens || 0) };
      out.truncated = data.stop_reason === "max_tokens";
    } else {
      var ch = (data.choices && data.choices[0]) || {};
      var msg = ch.message || {};
      out.text = msg.content || "";
      out.thinking = msg.reasoning_content || "";
      var ou = data.usage || {};
      out.usage = { input: ou.prompt_tokens, output: ou.completion_tokens, thinking: (ou.completion_tokens_details || {}).reasoning_tokens, total: ou.total_tokens };
      out.truncated = ch.finish_reason === "length";
    }
    return out;
  }

  /* the provider's own words for an error, when it sent any */
  function errorText(raw, data) {
    var e = data && data.error;
    if (e && typeof e === "object") return e.message || JSON.stringify(e).slice(0, 300);
    if (typeof e === "string") return e;
    if (data && data.message) return String(data.message);
    return String(raw || "").slice(0, 300);
  }

  /* with a proxy set, the request goes to the proxy with the provider address appended */
  function proxied(url) {
    var px = (settings.proxy || "").trim();
    return px ? px + encodeURIComponent(url) : url;
  }

  /* a rough count of the tokens of a text, before anything is sent: an estimate only */
  function estimate(text) {
    var ascii = 0, other = 0;
    Array.from(text).forEach(function (ch) { if (ch.charCodeAt(0) < 128) ascii++; else other++; });
    return Math.ceil(ascii / 4 + other * 0.7);
  }

  function setMsg(key, vars, error) {
    state.status = key ? { key: key, vars: vars || null, error: !!error } : null;
    renderMsg();
  }

  function httpFail(status, message) {
    var err = new Error(message);
    err.kind = "http";
    err.status = status;
    return err;
  }

  /* sends the box's text: the chat so far and the new message go to the provider; the reply joins the chat */
  function send() {
    if (state.busy) return;
    var text = els.input.value.trim();
    if (!text) return;
    var p = provider();
    var key = (keys[p.id] || "").trim();
    var model = (settings.model || "").trim();
    if (!key) { setMsg("maNoKey", null, true); return; }
    if (!model) { setMsg("maNoModel", null, true); return; }

    var userMsg = { role: "user", text: text };
    state.messages.push(userMsg);
    var history = state.messages.map(function (m) { return { role: m.role, text: m.text }; });
    var req = buildRequest(p, model, key, settings, history);
    var ctl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, TIMEOUT_MS) : null;
    var t0 = Date.now();
    state.busy = true;
    state.ctl = ctl;
    state.stopped = false;
    els.input.value = "";
    setMsg(null);
    renderAll();

    fetch(proxied(req.url), { method: "POST", headers: req.headers, body: JSON.stringify(req.body), signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        return r.text().then(function (raw) {
          var data = null;
          try { data = raw ? JSON.parse(raw) : null; } catch (e) {}
          if (!r.ok) throw httpFail(r.status, errorText(raw, data));
          return data || {};
        });
      })
      .then(function (data) {
        var out = parseResponse(p, data);
        state.messages.push({
          role: "assistant", text: out.text, thinking: out.thinking, usage: out.usage,
          truncated: out.truncated, ms: Date.now() - t0, provider: p.id, model: model
        });
        setMsg(null);
      })
      .catch(function (err) {
        /* the failed message leaves the chat and goes back into the box, so it can be sent again */
        var at = state.messages.indexOf(userMsg);
        if (at >= 0) state.messages.splice(at, 1);
        els.input.value = text;
        if (state.stopped) setMsg("maStopped");
        else if (err && err.kind === "http") setMsg("maHttpErr", { status: err.status, message: err.message }, true);
        else if (err && err.name === "AbortError") setMsg("maTimeout", null, true);
        else setMsg("maCorsErr", null, true);   /* no answer at all: the browser blocked it, or the network is down */
      })
      .then(function () {
        if (timer) clearTimeout(timer);
        state.busy = false;
        state.ctl = null;
        renderAll();
      });
  }

  function stop() {
    if (!state.ctl) return;
    state.stopped = true;
    state.ctl.abort();
  }

  function clearChat() {
    if (state.busy) stop();
    state.messages = [];
    setMsg(null);
    renderAll();
  }

  /* ---- drawing ---- */

  function usageRow(u, ms) {
    var parts = [];
    if (u.input != null) parts.push(t("maUsageIn") + " " + fmt(u.input));
    if (u.output != null) parts.push(t("maUsageOut") + " " + fmt(u.output));
    if (u.thinking != null) parts.push(t("maUsageThink") + " " + fmt(u.thinking));
    if (u.total != null) parts.push(t("maUsageTotal") + " " + fmt(u.total));
    if (ms != null) parts.push((ms / 1000).toFixed(1) + " s");
    return el("div", "ma-usage-row", parts.join(" · "));
  }

  function renderLog() {
    els.log.textContent = "";
    els.log.appendChild(els.empty);
    els.empty.hidden = state.messages.length > 0 || state.busy;
    state.messages.forEach(function (m) {
      var who = m.role === "user" ? t("maYou") : provider(m.provider).name + " · " + m.model;
      var row = el("div", "ma-row ma-" + m.role);
      row.appendChild(el("div", "ma-who", who));
      var bubble = el("div", "ma-bubble");
      if (m.thinking) {
        var det = el("details", "ma-think");
        det.appendChild(el("summary", null, t("maThoughts")));
        det.appendChild(el("pre", "ma-think-text", m.thinking));
        bubble.appendChild(det);
      }
      bubble.appendChild(el("div", "ma-text", m.text || (m.role === "assistant" ? t("maNoReply") : "")));
      if (m.truncated) bubble.appendChild(el("p", "ma-note ma-warn", t("maTruncated")));
      if (m.role === "assistant" && (m.usage || m.ms != null)) bubble.appendChild(usageRow(m.usage || {}, m.ms));
      row.appendChild(bubble);
      els.log.appendChild(row);
    });
    if (state.busy) els.log.appendChild(el("div", "ma-waiting", t("maWaiting")));
    els.log.scrollTop = els.log.scrollHeight;
  }

  function renderMsg() {
    var s = state.status;
    els.msg.textContent = s ? t(s.key, s.vars) : "";
    els.msg.classList.toggle("ma-error", !!(s && s.error));
  }

  function renderSettings() {
    var p = provider();
    els.provider.textContent = "";
    PROVIDERS.forEach(function (q) { els.provider.appendChild(new Option(q.name, q.id)); });
    els.provider.value = p.id;

    els.models.textContent = "";
    p.models.forEach(function (m) { els.models.appendChild(new Option(m, m)); });
    els.model.value = settings.model;

    els.key.value = keys[p.id] || "";

    els.thinking.textContent = "";
    p.levels.forEach(function (lv) { els.thinking.appendChild(new Option(t(LEVEL_KEY[lv]), lv)); });
    els.thinking.value = settings.thinking;
    els.thinkingWrap.hidden = p.levels.length < 2;

    els.temp.value = settings.temperature;
    els.tempOut.textContent = Number(settings.temperature).toFixed(1);
    els.tempNote.hidden = temperatureSent(p, settings.thinking);
    els.maxTokens.value = settings.maxTokens;
    els.system.value = settings.system;
    els.proxy.value = settings.proxy;

    var warn = p.direct === "proxy" ? t("maWarnProxy") : p.direct === "unknown" ? t("maWarnUnknown") : "";
    els.warn.textContent = warn;
    els.warn.hidden = !warn;
  }

  function renderUsage() {
    var sum = { input: 0, output: 0, thinking: 0, total: 0, requests: 0 };
    state.messages.forEach(function (m) {
      if (m.role !== "assistant") return;
      sum.requests++;
      var u = m.usage || {};
      sum.input += u.input || 0;
      sum.output += u.output || 0;
      sum.thinking += u.thinking || 0;
      sum.total += u.total || 0;
    });
    els.usage.textContent = "";
    [["maUsageIn", sum.input], ["maUsageOut", sum.output], ["maUsageThink", sum.thinking], ["maUsageTotal", sum.total], ["maUsageReq", sum.requests]]
      .forEach(function (row) {
        els.usage.appendChild(el("dt", null, t(row[0])));
        els.usage.appendChild(el("dd", null, fmt(row[1])));
      });
  }

  function renderBox() {
    var text = els.input.value.trim();
    els.estimate.textContent = text ? t("maEstimate", { n: fmt(estimate(text) + estimate(settings.system) + state.messages.reduce(function (n, m) { return n + estimate(m.text || ""); }, 0)) }) : "";
    els.run.disabled = state.busy || !text;
    els.stop.hidden = !state.busy;
  }

  function renderAll() {
    var p = provider();
    els.modelLabel.textContent = p.name + " · " + (settings.model || "—");
    renderSettings();
    renderLog();
    renderUsage();
    renderBox();
    renderMsg();
  }

  /* ---- start-up and events ---- */

  function init() {
    els.input = $("maInput");
    if (!els.input) return;
    els.log = $("maLog");
    els.empty = $("maEmpty");
    els.modelLabel = $("maModelLabel");
    els.clear = $("maClear");
    els.estimate = $("maEstimate");
    els.run = $("maRun");
    els.stop = $("maStop");
    els.msg = $("maMsg");
    els.provider = $("maProvider");
    els.model = $("maModel");
    els.models = $("maModels");
    els.key = $("maKey");
    els.keyClear = $("maKeyClear");
    els.thinkingWrap = $("maThinking").parentNode;
    els.thinking = $("maThinking");
    els.tempNote = $("maTempNote");
    els.temp = $("maTemp");
    els.tempOut = $("maTempOut");
    els.maxTokens = $("maMaxTokens");
    els.system = $("maSystem");
    els.proxy = $("maProxy");
    els.warn = $("maWarn");
    els.usage = $("maUsage");
    load();

    els.provider.addEventListener("change", function () {
      var p = provider(els.provider.value);
      settings.provider = p.id;
      settings.model = p.models[0] || "";
      settings.thinking = "default";
      saveSettings();
      renderAll();
    });
    els.model.addEventListener("change", function () { settings.model = els.model.value.trim(); saveSettings(); renderAll(); });
    els.key.addEventListener("input", function () { keys[provider().id] = els.key.value; saveKeys(); });
    els.keyClear.addEventListener("click", function () { keys[provider().id] = ""; saveKeys(); renderAll(); });
    els.thinking.addEventListener("change", function () { settings.thinking = els.thinking.value; saveSettings(); renderAll(); });
    els.temp.addEventListener("input", function () { settings.temperature = parseFloat(els.temp.value); saveSettings(); renderAll(); });
    els.maxTokens.addEventListener("change", function () {
      var n = Math.round(Number(els.maxTokens.value));
      settings.maxTokens = Math.min(MAX_OUTPUT, Math.max(1, isFinite(n) ? n : DEFAULTS.maxTokens));
      saveSettings();
      renderAll();
    });
    els.system.addEventListener("input", function () { settings.system = els.system.value; saveSettings(); renderBox(); });
    els.proxy.addEventListener("change", function () { settings.proxy = els.proxy.value.trim(); saveSettings(); });

    els.input.addEventListener("input", renderBox);
    els.input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); }
    });
    els.run.addEventListener("click", send);
    els.stop.addEventListener("click", stop);
    els.clear.addEventListener("click", clearChat);
    renderAll();
  }

  /* the language changed: the labels, the chat and the messages are written again */
  function refresh() {
    if (!els.input) return;
    renderAll();
  }

  Site.miniAi = { init: init, refresh: refresh };
})();
