/* Default look by platform, from the user agent and (Chromium only) Client Hints.
   Used only until the visitor chooses a layout (a saved choice always wins).
   Each DEFAULTS entry: [layout shown by default, Modern variant used when the header toggle leaves a retro layout].
   macOS 26 Tahoe, macOS 27 Golden Gate and later default to Liquid Glass.
   Browsers only expose what the OS reports, so:
     - Windows: the NT version is in the UA string. Windows 11 and 10 both say "NT 10.0", so Chromium's
       Client Hints (platformVersion, 13+ = Windows 11) are used when available. Firefox and Safari do not
       send them, so there Windows 11 is treated as Windows 10 (Flat).
     - macOS: Safari freezes the UA at "Mac OS X 10_15_7", so Client Hints give the real version where
       supported. Without them the Mac is assumed to be OS X 10.10 or later (Sequoia).
     - Linux: a web page cannot tell KDE from GNOME (or any other desktop), so Linux uses Modern. */
(() => {
  const MW = (window.MiniWin = window.MiniWin || {});

  const DEFAULTS = {
    win11: ['mica', 'mica'], win10: ['fluent', 'fluent'], win10_flat: ['flat', 'flat'], win8: ['flatmetro', 'flatmetro'], win7: ['aero', 'aero'], vista: ['aero', 'aero'],
    xp: ['luna', 'modern'], win2000: ['retro', 'modern'], win9x: ['retro', 'modern'],
    mac_tahoe: ['liquid', 'liquid'], mac_sequoia: ['sequoia', 'sequoia'], mac_aqua: ['aqua', 'modern'],
    mac_mavericks: ['modern-aqua', 'modern-aqua'], mac_yosemite: ['modern-aqua-yosemite', 'modern-aqua-yosemite'],
    ios: ['sequoia', 'sequoia'], android: ['material', 'material'], android4: ['holo', 'holo'], android5: ['material-1', 'material-1'],
    android9: ['material-2', 'material-2'],
    linux: ['adwaita', 'adwaita'], other: ['modern', 'modern'],
    mac_68k: ['system6', 'modern'], mac_ppc: ['platinum-lavender', 'modern'], nextstep: ['nextstep', 'modern'],
    os2: ['os2', 'modern'], beos: ['beos', 'modern']
  };

  /* the terrain wallpaper of Modern Aqua follows the macOS release: 10.10 Yosemite, 10.11 El Capitan, 10.12 Sierra,
     10.13 High Sierra, 10.14 Mojave, 10.15 Catalina. The frozen 10_15_7 value and unknown versions use Yosemite
     (or Catalina when the user agent says 10.15). */
  const WALLPAPERS = { 10: 'yosemite', 11: 'elcapitan', 12: 'sierra', 13: 'highsierra', 14: 'mojave', 15: 'catalina' };

  const RETRO_DEFAULTS = ['retro', 'luna', 'aqua', 'system6', 'platinum-lavender', 'nextstep', 'os2', 'beos'];

  const ua = navigator.userAgent || '';
  const uaData = navigator.userAgentData || null;
  let osVersion = null;   /* {platform, major, minor} from Client Hints, filled in asynchronously */

  const winKey = () => {
    const m = /Windows NT (\d+)\.(\d+)/.exec(ua);
    if (!m) return /Windows (?:95|98|Me|3\.1)/.test(ua) ? 'win9x' : 'win10';
    const maj = +m[1], min = +m[2];
    if (maj === 10) {
      if (osVersion && osVersion.platform === 'Windows' && osVersion.major >= 13) return 'win11';
      /* Windows 10 builds 10240 (1507) to 17763 (1809) get Flat; 1903 and later, and builds that are not known, get
         Fluent. A browser only reports the build through Client Hints. */
      const build = osVersion && osVersion.platform === 'Windows' ? osVersion.build : 0;
      return build >= 10240 && build <= 17763 ? 'win10_flat' : 'win10';
    }
    if (maj === 6 && min >= 2) return 'win8';   /* 6.2 = Windows 8, 6.3 = Windows 8.1 */
    if (maj === 6 && min === 1) return 'win7';
    if (maj === 6) return 'vista';
    if (maj === 5 && min >= 1) return 'xp';     /* 5.1 = Windows XP */
    if (maj === 5) return 'win2000';
    return 'win10';
  };

  const macKey = () => {
    let maj = 0, min = 0, fromHints = false;
    if (osVersion && osVersion.platform === 'macOS' && osVersion.major > 0) {
      maj = osVersion.major; min = osVersion.minor; fromHints = true;
    } else {
      const m = /Mac OS X (\d+)[_.](\d+)/.exec(ua);
      if (m) { maj = +m[1]; min = +m[2]; }
    }
    if (!maj) return 'mac_sequoia';
    /* Safari and Chromium freeze the macOS version in the user agent at 10_15_7. Without Client Hints that value
       cannot be trusted, so it is treated as the current macOS (Sequoia). Chromium's Client Hints give the real one. */
    if (!fromHints && maj === 10 && min === 15) return 'mac_sequoia';
    if (maj >= 26) return 'mac_tahoe';                      /* macOS 26 Tahoe and macOS 27 Golden Gate */
    if (maj >= 11) return 'mac_sequoia';                    /* macOS 11 Big Sur through macOS 15 Sequoia */
    if (maj === 10 && min >= 10) return 'mac_yosemite';     /* OS X 10.10 Yosemite through 10.15 Catalina */
    if (maj === 10 && min >= 4) return 'mac_mavericks';     /* OS X 10.4-10.9 */
    return 'mac_aqua';                                      /* OS X 10.0-10.3 */
  };

  /* Android versions: 4.0 to 4.4 get Holo (the default of those versions), 5.0 to 8.1 get Material 1 (the default of
     those versions), 9.0 to 11 get Material 2 (the default of those versions), and 12 and later, or a version the user
     agent does not give, get Material 3. The user agent gives the full version ("Android 4.4.2"). Chromium freezes it at
     "Android 10" on every later version, so its Client Hints (platformVersion) give the real one when they have arrived;
     until then, and in browsers that reduce the version to the major number, the user agent value is used. */
  const androidKey = () => {
    let maj = 0, min = 0;
    if (osVersion && osVersion.platform === 'Android' && osVersion.major > 0) {
      maj = osVersion.major; min = osVersion.minor;
    } else {
      const m = /Android\s+(\d+)(?:[._](\d+))?/i.exec(ua);
      if (!m) return 'android';
      maj = +m[1]; min = m[2] ? +m[2] : 0;
    }
    if (maj === 4 && min <= 4) return 'android4';                               /* 4.0 to 4.4: Holo */
    if ((maj >= 5 && maj <= 7) || (maj === 8 && min <= 1)) return 'android5';    /* 5.0 to 8.1: Material 1 */
    if (maj >= 9 && maj <= 11) return 'android9';                               /* 9.0 to 11: Material 2 */
    return 'android';                                                           /* 12 and later: Material 3 */
  };

  const detect = () => {
    if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
    if (/Android/i.test(ua)) return androidKey();
    if (/NeXT/.test(ua)) return 'nextstep';
    if (/BeOS/i.test(ua)) return 'beos';
    if (/OS\/2/.test(ua)) return 'os2';
    if (/Windows/.test(ua)) return winKey();
    if (/Macintosh|Mac OS X|Mac_PowerPC|Mac_68K|Mac_68000/i.test(ua)) {
      return /Mac OS X/.test(ua) ? macKey() : (/68K|68000|Mac_68/i.test(ua) ? 'mac_68k' : 'mac_ppc');
    }
    if (/Linux/.test(ua)) return 'linux';
    return 'other';
  };

  let current = detect();

  /* Client Hints (Chromium only) tell Windows 11 from 10 and give the real macOS version. They arrive
     asynchronously, so the synchronous guess above is replaced only if the visitor has not chosen yet. */
  const hintsReady = (uaData && typeof uaData.getHighEntropyValues === 'function')
    ? uaData.getHighEntropyValues(['platformVersion']).then(v => {
        const p = String(v.platformVersion || '').split('.').map(Number);
        osVersion = { platform: uaData.platform, major: p[0] || 0, minor: p[1] || 0, build: p[2] || 0 };
      }).catch(() => {})
    : Promise.resolve();

  MW.platform = {
    ua,
    hintsReady,
    detect,                                     /* look the platform up again (after Client Hints arrived) */
    current: () => current,
    setCurrent: key => { current = key; },
    defaultLook: () => DEFAULTS[current][0],    /* layout shown by default on this platform */
    modernLook: () => DEFAULTS[current][1],     /* Modern variant for this platform (also used by the BIOS list) */
    retroLook: () => {
      const d = DEFAULTS[current][0];
      return RETRO_DEFAULTS.includes(d) ? d : 'retro';
    },
    wallpaperKey: () => {
      if (osVersion && osVersion.platform === 'macOS' && osVersion.major === 10 && WALLPAPERS[osVersion.minor]) {
        return WALLPAPERS[osVersion.minor];
      }
      const m = /Mac OS X 10[_.](\d+)/.exec(ua);
      if (m && WALLPAPERS[+m[1]]) return WALLPAPERS[+m[1]];
      return 'yosemite';
    }
  };
})();
