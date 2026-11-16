/* The list of looks (layouts) and how each one maps to body classes and header labels.
   Pure data and small helpers: nothing here touches the page. */
(() => {
  const MW = (window.MiniWin = window.MiniWin || {});

  const RETRO = ['retro', 'luna', 'royale', 'zune', 'aqua', 'brushed', 'system6', 'nextstep', 'os2', 'beos'];
  const PLATINUM = ['platinum-lavender', 'platinum-lime', 'platinum-magenta'];
  const MODERN = ['modern', 'modern-aqua', 'modern-aqua-yosemite', 'material', 'plastik', 'modern-glass', 'aero',
                  'breeze', 'flat', 'flatmetro', 'fluent', 'adwaita', 'mica', 'oxygen', 'sequoia', 'liquid'];

  /* Body (and html) class that each look switches on, besides modern-mode / platinum-mode. */
  const LOOK_CLASS = {
    'modern-glass': 'modern-glass-mode', aero: 'aero-mode', breeze: 'breeze-mode', luna: 'luna-mode', royale: 'royale-mode', zune: 'zune-mode', flat: 'flat-mode', flatmetro: 'flatmetro-mode', fluent: 'fluent-mode',
    adwaita: 'adwaita-mode', aqua: 'aqua-mode', brushed: 'brushed-mode', mica: 'mica-mode', oxygen: 'oxygen-mode', sequoia: 'sequoia-mode',
    liquid: 'liquid-mode', 'modern-aqua': 'modern-aqua-mode', 'modern-aqua-yosemite': 'modern-aqua-yosemite-mode',
    material: 'material-mode', plastik: 'plastik-mode', system6: 'system6-mode', nextstep: 'nextstep-mode',
    os2: 'os2-mode', beos: 'beos-mode'
  };
  /* Every mode class, in the order they are toggled (keeps the class attribute identical to earlier versions). */
  const MODE_CLASSES = ['brushed-mode', 'modern-mode', 'modern-glass-mode', 'aero-mode', 'breeze-mode', 'luna-mode', 'royale-mode', 'zune-mode', 'flat-mode', 'flatmetro-mode', 'fluent-mode',
    'adwaita-mode', 'aqua-mode', 'mica-mode', 'oxygen-mode', 'sequoia-mode', 'liquid-mode', 'platinum-mode',
    'modern-aqua-mode', 'modern-aqua-yosemite-mode', 'material-mode', 'plastik-mode', 'system6-mode',
    'nextstep-mode', 'os2-mode', 'beos-mode'];
  /* Lime and magenta add an accent class to the body only (lavender is the base Platinum look). */
  const PLATINUM_ACCENTS = ['platinum-lime', 'platinum-magenta'];
  /* Modern Aqua terrain wallpapers: body.wp-<name> */
  const WALLPAPER_CLASSES = ['yosemite', 'elcapitan', 'sierra', 'highsierra', 'mojave', 'catalina'];

  /* Header switch labels: the Retro side shows the saved retro flavour, the Modern side the modern variant. */
  const RETRO_LABELS = {
    luna: 'Luna', royale: 'Royale', zune: 'Zune', aqua: 'Old Aqua', brushed: 'Brushed Metal', beos: 'BeOS', os2: 'OS/2', nextstep: 'NeXTSTEP', system6: 'System 6',
    'platinum-lavender': 'Platinum Lavender', 'platinum-lime': 'Platinum Lime', 'platinum-magenta': 'Platinum Magenta'
  };
  const MODERN_LABELS = {
    'modern-aqua': 'Mid Aqua', 'modern-aqua-yosemite': 'Modern Aqua', material: 'Material', plastik: 'Plastik',
    'modern-glass': 'Modern Glass', aero: 'Aero', breeze: 'Breeze', flat: 'Flat', flatmetro: 'Flat Metro', fluent: 'Fluent', adwaita: 'Adwaita', mica: 'Mica',
    oxygen: 'Oxygen', sequoia: 'Sequoia', liquid: 'Liquid Glass'
  };

  MW.looks = {
    RETRO, PLATINUM, MODERN, LOOK_CLASS, MODE_CLASSES, PLATINUM_ACCENTS, WALLPAPER_CLASSES, RETRO_LABELS, MODERN_LABELS,
    ALL: [...RETRO, ...PLATINUM, ...MODERN],
    isPlatinum: m => PLATINUM.includes(m),
    isModernVariant: m => MODERN.includes(m),
    /* a "retro flavour" is any look of the Retro layout family (Platinum included) */
    isRetroFlavour: m => RETRO.includes(m) || PLATINUM.includes(m),
    /* true for every look of the Modern layout family */
    isModern: m => !RETRO.includes(m) && !PLATINUM.includes(m)
  };
})();
