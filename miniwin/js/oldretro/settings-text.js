/* Text of the Settings window and of the BIOS-style OldRetro settings screen: Korean and English.
   Other languages use the same keys with a "set_" prefix in i18n/<lang>.js (see settingsT() in settings.js). */
(()=>{
  const MW=(window.MiniWin=window.MiniWin||{});
  MW.oldretro=MW.oldretro||{};
  MW.oldretro.SETTINGS_I18N={
    ko:{
      title:'설정',language:'언어',close:'닫기',on:'켬',off:'끔',motion:'애니메이션 제거',biosHelpMotion:'애니메이션 제거: 등장 효과, 화면 전환, 부드러운 스크롤과 부팅 재생을 끕니다. 모바일에서는 기본으로 켜집니다. 선택은 이 기기에 저장됩니다.',displayMode:'화면 모드',layout:'레이아웃',themeGroup:'사이트 테마',retro:'Retro',oldretro:'OldRetro',glass:'Modern Glass',glassHelp:'Modern Glass는 반투명·블러·둥근 레이어를 사용하는 Apple 스타일의 유리 질감입니다.',kpDefault:'문화어 기본 활성화',
      kpHelp:'문화어는 조선민주주의인민공화국(북한)의 표준어입니다. 이 설정을 켜 두면 언어 메뉴에서 한국어를 고를 때 기본으로 문화어 표기가 적용되고, 끄면 일반 한국어(남한 표준어) 표기로 보입니다. 영어 등 다른 언어에는 영향이 없으며, 선택은 이 기기에 저장됩니다.',
      biosHowDesktop:'이 창을 닫으려면 ESC를 누른 뒤 [Save & Exit]에서 Enter를 누르세요. 창 바깥을 눌러도 닫히지 않습니다.',
      biosHowTouch:'이 창을 닫으려면 창 바깥을 터치해 Save & Exit 창을 띄운 뒤 [Save & Exit]를 터치하세요.',
      biosHelpExitSave:'설정을 저장하고 이 창을 닫습니다.',
      biosHelpExitCancel:'Save & Exit 창을 닫고 설정 화면으로 돌아갑니다.',
      biosKeysDesktop:['\u2191\u2193: 항목 선택','Enter: 선택','ESC: Save & Exit'],
      biosKeysTouch:['터치: 항목 선택','바깥 터치: Save & Exit'],
      diffBtn:'Retro와 OldRetro의 차이',
      rows:[
        ['시대','Retro는 1995년 무렵 마우스 기반 Windows GUI를 재현합니다. OldRetro는 그보다 앞선 DOS 텍스트 모드 시절을 재현합니다.'],
        ['조작','Retro는 마우스로 창과 아이콘을 다룹니다. OldRetro는 화면 위쪽 F1~F6 메뉴와 키보드로 다룹니다.'],
        ['스크롤','Retro는 일반적인 마우스 휠 스크롤입니다. OldRetro는 PC에서는 Page Up/Down 키(또는 화면 하단 버튼)로만 움직이고, 모바일에서는 평소처럼 스와이프로 스크롤됩니다.'],
        ['화면','Retro는 회색 Windows 9x 스타일입니다. OldRetro는 파란 바탕의 단색 텍스트 화면(CLI)입니다.']
      ],
      biosLabel:'Display Mode',
      biosHelpDefault:'사이트의 화면 모드를 선택합니다. 현재: OldRetro (DOS 텍스트 모드 셸).',
      biosHelpRetro:'Retro: 마우스로 조작하는 Windows 95 스타일 GUI. 창, 아이콘, 일반 휠 스크롤.',
      biosHelpOldRetro:'OldRetro: DOS 텍스트 모드 CLI 셸. F1~F6 키보드 메뉴, 데스크톱에서는 Page Up/Down으로만 스크롤.',
      biosHelpGlass:'Modern Glass: 반투명 유리 질감의 Apple 스타일 화면. 선택하면 OldRetro를 나가 Modern Glass로 전환하며, 위쪽 토글로 Retro로 돌아오면 OldRetro가 다시 열립니다.',
      biosHelpAero:'Aero: Windows Vista/7 시절의 반투명 유리 창 느낌의 화면. 선택하면 OldRetro를 나가 Aero로 전환하며, 위쪽 토글로 Retro로 돌아오면 OldRetro가 다시 열립니다.',
      biosHelpBreeze:'Breeze: Linux KDE Plasma의 Breeze 스타일 화면. 선택하면 OldRetro를 나가 Breeze로 전환하며, 위쪽 토글로 Retro로 돌아오면 OldRetro가 다시 열립니다.',
      biosHelpLuna:'Luna: Windows XP 스타일의 파란 타이틀바와 베이지색 창 화면입니다. 선택하면 OldRetro를 나가 Luna로 전환하며, 위쪽 토글로 Modern을 거쳐 돌아오면 Luna가 다시 열립니다.',biosHelpRoyale:'Royale: Windows XP "Royale" 색 구성의 파란 타이틀바와 밝은 창 화면입니다. 선택하면 OldRetro를 나가 Royale로 전환하며, 위쪽 토글로 Modern을 거쳐 돌아오면 Royale이 다시 열립니다.',biosHelpZune:'Zune: Windows XP "Zune" 테마의 흑연색 타이틀바와 흰 창 화면입니다. 선택하면 OldRetro를 나가 Zune으로 전환하며, 위쪽 토글로 Modern을 거쳐 돌아오면 Zune이 다시 열립니다.',biosHelpFlat:'Flat: Windows 8/10 스타일의 평평한 단색 화면입니다. 선택하면 OldRetro를 나가 Flat으로 전환하며, 위쪽 토글로 Retro로 돌아오면 OldRetro가 다시 열립니다.',biosHelpFlatMetro:'Flat Metro: Windows 8 / 8.1 시작 화면의 평평한 단색 타일과 남색 배경입니다. 선택하면 OldRetro를 나가 Flat Metro로 전환하며, 위쪽 토글로 Retro를 거쳐 돌아오면 Flat Metro가 다시 열립니다.',biosHelpNeobrutalism:'Neobrutalism: 굵은 검정 테두리와 번짐 없는 딱딱한 그림자, 원색 블록을 쓰는 Modern 화면입니다. 선택하면 OldRetro를 나가 Neobrutalism으로 전환하며, 위쪽 토글로 Retro를 거쳐 돌아오면 Neobrutalism이 다시 열립니다.',biosHelpNeumorphism:'Neumorphism: 같은 색 면이 빛과 그림자로 솟아오르거나 눌린 듯 보이는 밝은 회색 화면입니다. 파란 강조색과 빨간 경고색을 씁니다. 선택하면 OldRetro를 나가 Neumorphism으로 전환하며, 위쪽 토글로 Retro를 거쳐 돌아오면 Neumorphism이 다시 열립니다.',biosHelpFluent:'Fluent: Windows 10 1903 – 22H2의 아크릴 반투명 창과 파란 강조색입니다. 선택하면 OldRetro를 나가 Fluent로 전환하며, 위쪽 토글로 Retro를 거쳐 돌아오면 Fluent가 다시 열립니다.',biosHelpAdwaita:'Adwaita: GNOME Adwaita 스타일의 둥근 모서리 밝은 화면입니다. 선택하면 OldRetro를 나가 Adwaita로 전환하며, 위쪽 토글로 Retro로 돌아오면 OldRetro가 다시 열립니다.',biosHelpAqua:'Aqua: Mac OS X의 Aqua 스타일입니다. 광택 메뉴바, 신호등 창 버튼, 파란 캡슐 버튼을 씁니다. 선택하면 OldRetro를 나가 Aqua로 전환하며, 위쪽 토글로 Retro로 돌아오면 OldRetro가 다시 열립니다.',biosHelpBrushed:'Brushed Metal: Mac OS X Panther / Tiger의 긁힌 금속 질감 창입니다. 선택하면 OldRetro를 나가 Brushed Metal로 전환하며, 위쪽 토글로 Retro를 거쳐 돌아오면 Brushed Metal이 다시 열립니다.',biosHelpMica:'Mica: Windows 11 스타일의 밝은 표면, 둥근 모서리, 파란 강조색, 알약 모양 토글입니다. 선택하면 OldRetro를 나가 Mica로 전환합니다.',biosHelpOxygen:'Oxygen: 이전 KDE Plasma 4의 Oxygen 스타일입니다. 어두운 패널, 광택 버튼, 파란 강조색을 씁니다. 선택하면 OldRetro를 나가 Oxygen으로 전환합니다.',biosHelpSequoia:'Sequoia: macOS Sequoia(15)의 화면 스타일입니다. 반투명 메뉴 막대, 둥근 창, 신호등 모양 창 버튼과 시스템 파란색 강조색을 씁니다. 선택하면 OldRetro를 나가 Sequoia로 전환하며, 위쪽 토글로 Retro로 돌아오면 OldRetro가 다시 열립니다.',biosHelpLiquid:'Liquid Glass: 빛을 굴절시키는 액체 유리 질감의 화면입니다. 파란색과 시안색 강조, 캡슐 모양 버튼을 씁니다. 선택하면 OldRetro를 나가 Liquid Glass로 전환하며, 위쪽 토글로 Retro로 돌아오면 OldRetro가 다시 열립니다.',biosHelpModern:'Modern: 깔끔한 Windows 11 스타일의 밝은 화면. 선택하면 OldRetro를 나가 Modern으로 전환하며, 위쪽 토글로 Retro로 돌아오면 OldRetro가 다시 열립니다.'
    },
    en:{biosHelpLuna:'Luna: the Windows XP look, with blue title bars and beige windows. Selecting it leaves OldRetro for Luna; switching back to Retro with the top toggle brings OldRetro back.',biosHelpFlat:'Flat: the flat, solid-colour Windows 8/10 look. Selecting it leaves OldRetro for Flat; switching back to Retro with the top toggle brings OldRetro back.',biosHelpFlatMetro:'Flat Metro: the flat, solid-colour tiles and navy background of the Windows 8 / 8.1 Start screen. Choosing it leaves OldRetro for Flat Metro; going back with the top toggle reopens Flat Metro.',biosHelpNeumorphism:'Neumorphism: a light grey screen in one colour, with surfaces that look raised or pressed by soft light and shadow. Blue accent, red for alerts. Choosing it leaves OldRetro for Neumorphism; going back with the top toggle reopens Neumorphism.',biosHelpFluent:'Fluent: the acrylic, translucent blur and blue accent of Windows 10 1903 – 22H2. Choosing it leaves OldRetro for Fluent; going back with the top toggle reopens Fluent.',biosHelpAdwaita:'Adwaita: the rounded, light GNOME Adwaita look. Selecting it leaves OldRetro for Adwaita; switching back to Retro with the top toggle brings OldRetro back.',
      title:'Settings',language:'Language',close:'Close',on:'On',off:'Off',motion:'Reduce motion',biosHelpMotion:'Reduce motion: turns off entrance effects, transitions, smooth scrolling and the boot replay. On phones it is on by default. The choice is saved on this device.',displayMode:'Display mode',layout:'Layout',themeGroup:'Site themes',retro:'Retro',oldretro:'OldRetro',glass:'Modern Glass',glassHelp:'Modern Glass uses translucent, blurred and rounded layers inspired by Apple-style glass interfaces.',kpDefault:'Use \ubb38\ud654\uc5b4 by default',
      kpHelp:'\ubb38\ud654\uc5b4 (Munhwaeo) is the standard form of Korean used in North Korea. When this is on, choosing Korean in the language menu shows the site in \ubb38\ud654\uc5b4 wording by default; when it is off, you get regular (South Korean standard) Korean. Other languages are not affected, and the choice is saved on this device.',
      biosHowDesktop:'To close this window, press ESC, then press Enter on [Save & Exit]. Clicking outside the window does not close it.',
      biosHowTouch:'To close this window, tap outside it to open the Save & Exit box, then tap [Save & Exit].',
      biosHelpExitSave:'Save the settings and close this window.',
      biosHelpExitCancel:'Dismiss the Save & Exit box and return to Setup.',
      biosKeysDesktop:['\u2191\u2193: Select Item','Enter: Select','ESC: Save & Exit'],
      biosKeysTouch:['Tap: Select Item','Tap outside: Save & Exit'],
      diffBtn:'Difference between Retro and OldRetro',
      rows:[
        ['Era','Retro recreates the mouse-driven Windows GUI of around 1995. OldRetro goes back further, to the DOS text-mode era.'],
        ['Control','Retro is driven with a mouse over windows and icons. OldRetro is driven with the keyboard through the F1\u2013F6 menu bar.'],
        ['Scrolling','Retro scrolls normally with the mouse wheel. On desktop, OldRetro only moves via Page Up/Down (or the on-screen buttons); on mobile, ordinary swipe scrolling still works.'],
        ['Look','Retro uses the gray Windows 9x chrome. OldRetro is a blue, monospace text screen (CLI).']
      ],
      biosLabel:'Display Mode',
      biosHelpDefault:'Choose the site\u2019s display mode. Current: OldRetro (DOS text-mode shell).',
      biosHelpRetro:'Retro: the mouse-driven, Windows 95-style GUI. Windows, icons, normal wheel scrolling.',
      biosHelpOldRetro:'OldRetro: the DOS text-mode CLI shell. F1\u2013F6 keyboard menu, Page Up/Down scrolling only on desktop.',
      biosHelpGlass:'Modern Glass: the translucent, Apple-style glass look. Selecting it leaves OldRetro for Modern Glass; switching back to Retro with the top toggle brings OldRetro back.',
      biosHelpAero:'Aero: the translucent glass-window look of Windows Vista/7. Selecting it leaves OldRetro for Aero; switching back to Retro with the top toggle brings OldRetro back.',
      biosHelpBreeze:'Breeze: the look of KDE Plasma on Linux. Selecting it leaves OldRetro for Breeze; switching back to Retro with the top toggle brings OldRetro back.',
      biosHelpAqua:'Aqua: the Mac OS X Aqua look, with a glossy menu bar, traffic-light window buttons and blue capsule buttons. Selecting it leaves OldRetro for Aqua; switching back to Retro with the top toggle brings OldRetro back.',biosHelpBrushed:'Brushed Metal: the brushed-steel windows of Mac OS X Panther and Tiger. Choosing it leaves OldRetro for Brushed Metal; going back with the top toggle reopens Brushed Metal.',biosHelpNeobrutalism:'Neobrutalism: thick black outlines, hard shadows with no blur, and blocks of primary colour on a cream page. Selecting it leaves OldRetro for Neobrutalism; going back with the top toggle reopens Neobrutalism.',biosHelpMica:'Mica: the Windows 11 look, with soft light surfaces, rounded corners, a blue accent and pill toggles. Selecting it leaves OldRetro for Mica.',biosHelpOxygen:'Oxygen: the KDE Plasma 4 Oxygen look, with a dark panel, glossy buttons and a blue highlight. Selecting it leaves OldRetro for Oxygen.',biosHelpSequoia:'Sequoia: the macOS Sequoia (15) look, with a translucent menu bar, rounded frosted windows, traffic-light buttons and a system-blue accent. Selecting it leaves OldRetro for Sequoia.',biosHelpLiquid:'Liquid Glass: a light-bending liquid glass look with blue and cyan accents and capsule buttons. Selecting it leaves OldRetro for Liquid Glass; switching back to Retro with the top toggle brings OldRetro back.',biosHelpModern:'Modern: the clean, light Windows 11-style look. Selecting it leaves OldRetro for Modern; switching back to Retro with the top toggle brings OldRetro back.'
    }
  };
})();
