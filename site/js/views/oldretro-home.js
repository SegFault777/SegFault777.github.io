/* OldRetro on the home page: the same DOS-blue text screen MiniWin uses, showing the home content. */
(function () {
  var Site = window.Site;
  var S = Site.state;
  var orScreen = null, orBody = null, orStatus = null, orBuf = "", orKeysBound = false;

  function buildOldRetroHome() {
    if (orScreen || !Site.i18n.loaded()) return;   /* the texts come with the page: no screen before them */
    orScreen = document.createElement("div");
    orScreen.id = "oldretroScreen";
    orScreen.innerHTML =
      '<div class="or-titlebar">SEGFAULT777.EXE \u2014 TEXT MODE HOME</div>' +
      '<div class="or-menubar" id="orHomeMenu"></div>' +
      '<div class="or-body" id="orHomeBody" tabindex="0"></div>' +
      '<div class="or-statusbar" id="orHomeStatus"></div>' +
      '<div class="or-pagectrl"><button type="button" id="orHomeUp">\u25b2 PAGE UP</button><button type="button" id="orHomeDown">\u25bc PAGE DOWN</button></div>';
    document.body.appendChild(orScreen);
    orBody = orScreen.querySelector("#orHomeBody");
    orStatus = orScreen.querySelector("#orHomeStatus");
    orScreen.querySelector("#orHomeUp").addEventListener("click", function () { orBody.scrollTop -= orBody.clientHeight * 0.8; });
    orScreen.querySelector("#orHomeDown").addEventListener("click", function () { orBody.scrollTop += orBody.clientHeight * 0.8; });

    var menu = orScreen.querySelector("#orHomeMenu");
    [["HOME", "home"], ["MINIWIN", "miniwin"], ["GITHUB", "github"], ["GUI", "gui"]].forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = it[0];
      b.addEventListener("click", function () { orMenu(it[1]); });
      menu.appendChild(b);
    });

    orBody.innerHTML = "";
    var win = document.createElement("div");
    win.className = "or-window";
    var title = document.createElement("div");
    title.className = "or-win-title";
    title.textContent = "1. HOME";
    win.appendChild(title);
    var d = Site.i18n.dict();
    title.textContent = d.orHome;
    var text = document.createElement("pre");
    text.style.whiteSpace = "pre-wrap";
    text.style.wordBreak = "break-word";
    text.textContent =
      "SEGFAULT777\n\n" + d.intro + "\n\n" +
      "[ MINIWIN ]  " + d.orMiniwinDesc + "\n" +
      "[ GITHUB  ]  https://github.com/SegFault777";
    win.appendChild(text);
    orBody.appendChild(win);
    var prompt = document.createElement("pre");
    prompt.className = "or-prompt";
    prompt.style.whiteSpace = "pre-wrap";
    prompt.style.marginTop = "18px";
    prompt.textContent =
      "F1 HOME    F2 MINIWIN    F3 GITHUB    F4 GUI\n\n" +
      "C:\\SEGFAULT777> HOME\n" +
      "C:\\SEGFAULT777> _";
    orBody.appendChild(prompt);

    orStatus.textContent = d.orStatus;
    /* typing RETRO returns to the GUI, as in MiniWin (bound once) */
    if (!orKeysBound) document.addEventListener("keydown", function (e) {
      if (!document.body.classList.contains("oldretro-mode") || S.view === "miniwin") return;
      var fkeys = { F1: "home", F2: "miniwin", F3: "github", F4: "gui" };
      if (fkeys[e.key]) { e.preventDefault(); orMenu(fkeys[e.key]); return; }
      if (e.key && e.key.length === 1) orBuf = (orBuf + e.key.toLowerCase()).slice(-5);
      if (orBuf === "retro") { orBuf = ""; orMenu("gui"); }
    });
    orKeysBound = true;
  }

  function orMenu(name) {
    if (name === "home") Site.router.go("home");
    else if (name === "miniwin") Site.router.go("miniwin");
    else if (name === "github") window.open("https://github.com/SegFault777", "_blank", "noopener");
    else if (name === "gui") Site.bridge.send({ miniwin: "exitOldRetro" });
  }

  function syncOldRetroHome() {
    var on = document.body.classList.contains("oldretro-mode");
    if (on) buildOldRetroHome();
    if (!orScreen) return;
    var show_ = on && S.view !== "miniwin" && S.view !== "themetest" && S.view !== "minidaw";
    if (show_) {
      var hb = document.querySelector("header.top");
      orScreen.style.top = (hb ? Math.round(hb.getBoundingClientRect().bottom) : 52) + "px";
    }
    orScreen.style.display = show_ ? "" : "none";
  }


  /* the screen is rebuilt in the new language after a language change */
  function discard() {
    if (orScreen) { orScreen.remove(); orScreen = null; }
  }

  Site.oldretroHome = { sync: syncOldRetroHome, discard: discard };
})();
