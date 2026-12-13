/* Link to the MiniWin iframe: a queue that waits until MiniWin has loaded, the "ready" handshake, and the messages MiniWin
   sends back (its html/body classes, its stylesheets, the Retro/Modern switch labels, "settings closed", a theme chosen
   in its Layout menu). What the page sends MiniWin for the site theme is in site-theme.js (publish). */
(function () {
  var Site = window.Site;
  var S = Site.state;
  var frame = document.getElementById("miniwinFrame");
  var slot = document.getElementById("mainStyleSwitch");
  var ready = false, queue = [];
  var loadedSheets = {};
  var readyPing = null;

  /* Every request to MiniWin goes through here: it waits until MiniWin has loaded. */
  /* The frame can finish loading before this script runs, so the frame's "ready" message may already be gone.
     Ask until it answers (any message from the frame counts as ready), and flush whatever was queued. */
  function markReady() {
    if (ready) return;
    ready = true;
    queue.splice(0).forEach(send);
  }
  function send(msg) {
    if (ready && frame.contentWindow) frame.contentWindow.postMessage(msg, "*");
    else queue.push(msg);
  }

  /* The theme's stylesheets, loaded once from MiniWin's folder. A look's bundle that MiniWin has switched off is
     switched off here too, so the home page never keeps the rules of a look that is no longer chosen. */
  function applySheets(list) {
    list = list || [];
    Object.keys(loadedSheets).forEach(function (href) {
      loadedSheets[href].disabled = list.indexOf(href) < 0;
    });
    list.forEach(function (href) {
      if (!href || loadedSheets[href]) return;
      var c = document.createElement("link");
      c.rel = "stylesheet";
      c.href = "miniwin/" + href;
      document.head.appendChild(c);
      loadedSheets[href] = c;
    });
  }

  /* The Retro / Modern switch shown in this header. Its state comes from MiniWin. */
  function renderSwitch(state) {
    if (!slot.firstElementChild) {
      slot.innerHTML =
        '<div class="style-switch" role="group" aria-label="Visual style">' +
        '<span class="style-label"></span>' +
        '<button class="style-toggle" type="button"><span></span></button>' +
        '<span class="style-label"></span></div>';
      slot.querySelector("button").addEventListener("click", function () {
        send({ miniwin: "toggleStyle" });
      });
    }
    var labels = slot.querySelectorAll(".style-label");
    (state.switchLabels || []).forEach(function (t, i) { if (labels[i]) labels[i].textContent = t; });
    var b = slot.querySelector("button");
    b.setAttribute("aria-pressed", state.pressed || "false");
    b.setAttribute("aria-label", "Switch between Retro and Modern");
  }

  function onMessage(e) {
    if (e.source !== frame.contentWindow || !e.data || !e.data.miniwin) return;
    var m = e.data;
    markReady();
    if (m.miniwin === "ready") {
      /* nothing more: markReady() has run */
    } else if (m.miniwin === "state") {
      Site.themeSync.applyBodyClasses(m);
      applySheets(m.sheets);
      renderSwitch(m);
    } else if (m.miniwin === "settingsOpened") {
      Site.shell.settingsOpened();
    } else if (m.miniwin === "settingsClosed") {
      Site.shell.settingsClosed();
    } else if (m.miniwin === "chooseSiteTheme") {
      if (Site.siteTheme) Site.siteTheme.choose(m.id || null);   /* a theme's id, or null for a built-in layout */
    }
  }

  /* Started once by main.js. */
  function init() {
    readyPing = setInterval(function () {
      if (ready) { clearInterval(readyPing); return; }
      if (frame.contentWindow) frame.contentWindow.postMessage({ miniwin: "state" }, "*");
    }, 150);
    window.addEventListener("message", onMessage);
  }

  Site.bridge = { init: init, send: send, frame: frame };
})();
