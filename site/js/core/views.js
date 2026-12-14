/* The views of the home page, listed once. shell.js, router.js, theme-sync.js and oldretro-home.js read this list;
   nothing else names a view. A view with `module` loads it the first time the view opens (views.ensure): a tool's
   texts (the "tools" group of js/data/i18n) and its script, then its init, once. `scroll` is the id of the box that
   scrolls below the bars (null for MiniWin, which scrolls inside its frame). `group` is the nav tab that stays lit. */
(function () {
  var Site = (window.Site = window.Site || {});
  var UTILITY = "utility";
  function tool(api, file) { return { api: api, src: "site/js/views/" + file, tools: true }; }
  var LIST = [
    { name: "home", scroll: "home" },
    { name: "miniwin", scroll: null },
    { name: "themetest", scroll: "themeTest" },
    { name: "minidaw", scroll: "minidaw" },
    { name: "utility", scroll: "utility", module: { api: "utilitySearch", src: "site/js/views/utility-search.js" } },
    { name: "githubrandom", scroll: "githubRandom", group: UTILITY, module: tool("githubRandom", "github-random.js") },
    { name: "githubinspector", scroll: "githubInspector", group: UTILITY, module: tool("githubInspector", "github-inspector.js") },
    { name: "hexviewer", scroll: "hexViewer", group: UTILITY, module: tool("hexViewer", "hex-viewer.js") },
    { name: "baseconverter", scroll: "baseConverter", group: UTILITY, module: tool("baseConverter", "base-converter.js") },
    { name: "themeplayground", scroll: "themePlayground", group: UTILITY, module: tool("themePlayground", "theme-playground.js") },
    { name: "minitranslator", scroll: "miniTranslator", group: UTILITY, module: tool("miniTranslator", "mini-translator.js") },
    { name: "miniai", scroll: "miniAi", group: UTILITY, module: tool("miniAi", "mini-ai.js") }
  ];
  var BY_NAME = {};
  LIST.forEach(function (v) { BY_NAME[v.name] = v; });
  var ready = {};          /* name -> promise: the view's module is loaded and initialised (once) */
  var toolUp = false;      /* a tool has been initialised: its texts follow a language change */

  /* an unknown name is Home, as before */
  function byName(name) { return BY_NAME[name] || BY_NAME.home; }
  function isHash(h) { return h !== "home" && !!BY_NAME[h]; }
  function navOf(name) { var v = byName(name); return v.group || v.name; }
  function bodyClass(name) { return name === "home" ? "" : name + "-open"; }
  function openClasses() { return LIST.filter(function (v) { return v.name !== "home"; }).map(function (v) { return v.name + "-open"; }); }
  function anyTool() { return toolUp; }

  function ensure(name) {
    var v = byName(name);
    if (!v.module) return Promise.resolve();
    if (!ready[name]) {
      ready[name] = Site.i18n.load(Site.i18n.chain(), v.module.tools ? ["home", "tools"] : ["home"])
        .then(function () { return Site.loader.script(v.module.src); })
        .then(function () {
          var api = Site[v.module.api];
          if (!api || !api.init) throw new Error(v.module.api + " is missing");
          api.init();
          if (v.module.tools) {
            toolUp = true;
            Site.i18n.translate(document.getElementById(v.scroll));   /* the tool's own labels, in this language */
          }
        })
        .catch(function (e) { delete ready[name]; console.warn("The view " + name + " did not load:", e); });
    }
    return ready[name];
  }

  Site.views = { list: LIST, byName: byName, isHash: isHash, navOf: navOf, bodyClass: bodyClass,
                 openClasses: openClasses, anyTool: anyTool, ensure: ensure };
})();
