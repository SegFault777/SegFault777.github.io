/* The looks (layouts): helpers over the registry. The data is looks.json, copied by the build into
   js/theme/looks-registry.js (window.MiniWin.lookRegistry, in menu order). Nothing here touches the page.
   To add a look, see README.md ('Adding a layout'): the scripts that show the menus, the BIOS popup and the layout guide
   all read this list, so no other script needs a change. */
(() => {
  const MW = (window.MiniWin = window.MiniWin || {});
  const REG = MW.lookRegistry || [];

  const byKey = {};
  REG.forEach(e => { byKey[e.key] = e; });
  /* the looks proper (the OldRetro mode is listed in the registry, but it is not a look) */
  const LOOK_LIST = REG.filter(e => e.kind !== 'oldretro');

  /* the class the Platinum family or the Modern side puts on <html> and <body> (the family class) */
  const familyClass = e => (e.side === 'modern' ? 'modern-mode' : (e.platinum ? 'platinum-mode' : null));
  /* every class the look switches on the page: the family class and its own classes (<html> and <body>) */
  const modeClassesOf = e => [familyClass(e), ...e.classes].filter(Boolean);
  /* the classes that identify a look on screen (the modern side class is not one: a Modern look has none of its own) */
  const identifyOf = e => [e.platinum ? 'platinum-mode' : null, ...e.classes, e.accent].filter(Boolean);

  /* Body (and html) classes of every look, and the accent classes (body only). */
  const MODE_CLASSES = [...new Set(LOOK_LIST.flatMap(modeClassesOf))];
  const PLATINUM_ACCENTS = LOOK_LIST.map(e => e.accent).filter(Boolean);
  /* Modern Aqua terrain wallpapers: body.wp-<name> (the name follows the macOS release, see platform.js) */
  const WALLPAPER_CLASSES = ['yosemite', 'elcapitan', 'sierra', 'highsierra', 'mojave', 'catalina'];

  const RETRO = LOOK_LIST.filter(e => e.side === 'retro' && !e.platinum).map(e => e.key);
  const PLATINUM = LOOK_LIST.filter(e => e.platinum).map(e => e.key);
  const MODERN = LOOK_LIST.filter(e => e.side === 'modern').map(e => e.key);

  /* Header switch labels: the Retro side shows the saved retro flavour, the Modern side the modern variant. */
  const labelsOf = list => Object.fromEntries(list.map(e => [e.key, e.label]));
  const RETRO_LABELS = labelsOf(LOOK_LIST.filter(e => e.side === 'retro'));
  const MODERN_LABELS = labelsOf(LOOK_LIST.filter(e => e.side === 'modern'));

  /* the looks that can be told apart on screen, the most specific first (platinum lime before platinum lavender) */
  const RECOGNISE = LOOK_LIST.filter(e => identifyOf(e).length > 0)
    .sort((a, b) => identifyOf(b).length - identifyOf(a).length);

  /* the flags a script checks on the page (glass: pointer highlight and refraction; terrain: the wallpaper) */
  const FLAG_CLASSES = {
    glass: LOOK_LIST.filter(e => e.glass).flatMap(modeClassesOf),
    terrain: LOOK_LIST.filter(e => e.terrain).flatMap(modeClassesOf)
  };

  MW.looks = {
    RETRO, PLATINUM, MODERN,
    ALL: LOOK_LIST.map(e => e.key),                       /* every look, in menu order */
    ORDER: REG.map(e => e.key),                           /* every layout, OldRetro included, in menu order */
    MODE_CLASSES, PLATINUM_ACCENTS, WALLPAPER_CLASSES, RETRO_LABELS, MODERN_LABELS,
    /* the registry entry of a layout (undefined for an unknown key) */
    entry: key => byKey[key],
    label: key => (byKey[key] ? byKey[key].label : key),
    /* the body classes a look switches on, and its accent class (body only, or null) */
    modeClasses: key => (byKey[key] ? modeClassesOf(byKey[key]) : []),
    accent: key => (byKey[key] && byKey[key].accent) || null,
    /* the look on screen, from a classList (null when none of the looks' classes is there) */
    lookOnScreen: classList => {
      const hit = RECOGNISE.find(e => identifyOf(e).every(c => classList.contains(c)));
      return hit ? hit.key : null;
    },
    /* true when the classList has one of the classes of a flag ('glass' or 'terrain') */
    hasFlagOn: (flag, classList) => (FLAG_CLASSES[flag] || []).some(c => classList.contains(c)),
    hasFlag: (flag, key) => !!(byKey[key] && byKey[key][flag]),
    isPlatinum: m => PLATINUM.includes(m),
    isModernVariant: m => MODERN.includes(m),
    /* a "retro flavour" is any look of the Retro layout family (Platinum included) */
    isRetroFlavour: m => RETRO.includes(m) || PLATINUM.includes(m),
    /* true for every look of the Modern layout family */
    isModern: m => MODERN.includes(m)
  };
})();
