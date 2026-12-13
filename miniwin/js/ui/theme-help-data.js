/* Text of the layout guide (theme-help.js): the window's own labels (TEXT) and, for every layout, the five lines
   shown when its button is pressed (L[layout]: n = name; ko / en: m = motif, f = features, d = devices, p = pros,
   c = cons). */
(() => {
  const MW = (window.MiniWin = window.MiniWin || {});
  const TEXT = {
    ko: {title:'레이아웃 설명', motif:'모티브', feature:'특징', device:'적용 기기', pro:'장점', con:'단점', close:'닫기', hint:'레이아웃을 누르면 설명이 나옵니다.'},
    en: {title:'Layout guide', motif:'Motif', feature:'Features', device:'Devices', pro:'Pros', con:'Cons', close:'Close', hint:'Press a layout to read its description.'}
  };
  const L = {
 "retro": {
  "n": "Retro",
  "ko": {
   "m": "윈도우 95/98 시절의 회색 입체 UI.",
   "f": "회색 베벨과 파란 제목 막대를 쓰는 클래식 Windows 9x 스타일입니다. 메뉴와 버튼이 각진 입체 모양이라 옛 PC 느낌이 가장 강합니다.",
   "d": "커널이 Win9X거나 NT 5.0 이하일 때. (Win 95 – Win ME / Win 2000 / Win 2000 Server)",
   "p": "가볍고 빠르며 그래픽 요구가 낮습니다.",
   "c": "대비가 강하고 장식이 적어 현대 화면에서는 답답하게 느껴질 수 있습니다."
  },
  "en": {
   "m": "Windows 95/98 era UI.",
   "f": "Grey bevels and a blue title bar in the classic Windows 9x style. Square, bevelled menus and buttons give the strongest old-PC feel.",
   "d": "When the kernel is Win9X or NT 5.0 or lower. (Win 95 – Win ME / Win 2000 / Win 2000 Server)",
   "p": "Light, fast, and undemanding on graphics.",
   "c": "High contrast and sparse decoration can feel cramped on modern screens."
  }
 },
 "oldretro": {
  "n": "OldRetro",
  "ko": {
   "m": "DOS 텍스트 모드 셸과 BIOS 설정 화면.",
   "f": "화면 전체를 텍스트 기반으로 그리고, 레이아웃을 BIOS 스타일 목록에서 고릅니다. 설정 창 대신 BIOS 화면이 열리며, 끄면 이전 레이아웃으로 돌아갑니다.",
   "d": "특수한 경우가 아니라면 기본값이 아님.",
   "p": "DOS와 BIOS의 감성을 그대로 살리고 키보드 조작이 빠릅니다.",
   "c": "마우스 중심 사용에는 불편하고, 텍스트 위주 화면이 처음에는 낯섭니다."
  },
  "en": {
   "m": "DOS text-mode shell and BIOS setup screen.",
   "f": "The whole screen is drawn as text, and layouts are chosen from a BIOS-style list. Setup opens as a BIOS screen instead of a settings window; turning the mode off returns to the previous layout.",
   "d": "Not the default unless in a special case.",
   "p": "Keeps the DOS and BIOS feel and is quick to use from the keyboard.",
   "c": "Awkward for mouse-first use, and the text-heavy screens feel unfamiliar at first."
  }
 },
 "luna": {
  "n": "Luna",
  "ko": {
   "m": "Windows XP의 파란 Luna 테마.",
   "f": "파란 제목 막대와 둥근 버튼, 밝은 면과 입체 그라데이션 테두리로 XP 시절의 창 모양을 재현합니다.",
   "d": "커널이 NT 5.1이나 5.2일 때. (Win XP / Win Server 2003)",
   "p": "익숙하고 화려한 파란 테마라 시각적 개성이 뚜렷합니다.",
   "c": "그라데이션이 많아 최신 기기에서는 옛 느낌이 강하고 무겁게 보일 수 있습니다."
  },
  "en": {
   "m": "The blue Luna theme of Windows XP.",
   "f": "Blue title bars, rounded buttons, a light face and graded bevelled edges recreate the window look of the XP era.",
   "d": "When the kernel is NT 5.1 or 5.2. (Win XP / Win Server 2003)",
   "p": "Familiar and colourful, with a strong blue identity.",
   "c": "The many gradients can look dated and heavy on modern hardware."
  }
 },
 "royale": {
  "n": "Royale",
  "ko": {
   "m": "Windows XP의 \"Royale\" 색 구성.",
   "f": "파란 제목 막대와 밝은 창 바탕, 같은 색으로 맞춘 단추와 메뉴를 쓰는 Windows XP 스타일입니다. Luna보다 차분한 파란색과 연한 하늘색 면이 특징입니다.",
   "d": "커널이 NT 5.1이나 5.2일 때. (Win XP / Windows Server 2003)",
   "p": "익숙한 XP 느낌에 색이 한결 차분합니다.",
   "c": "Luna와 비슷한 그라데이션을 써서 현대 화면에서는 무겁게 보일 수 있습니다."
  },
  "en": {
   "m": "The \"Royale\" colour scheme of Windows XP.",
   "f": "Blue title bars and a light window face with buttons and menus in the same palette, in the Windows XP style. Calmer blues and a pale sky-blue surface than Luna.",
   "d": "When the kernel is NT 5.1 or 5.2. (Win XP / Windows Server 2003)",
   "p": "Familiar XP feel with calmer colours.",
   "c": "Gradients like Luna's can look heavy on modern screens."
  }
 },
 "zune": {
  "n": "Zune",
  "ko": {
   "m": "Windows XP의 Zune 테마.",
   "f": "흑연색 제목 막대와 흰 창 바탕, 주황색 강조색을 쓰는 어두운 Windows XP 스타일입니다. 시작 메뉴와 작업 표시줄도 회색 계열이고, 켜진 토글과 기본 단추는 주황색입니다.",
   "d": "커널이 NT 5.1이나 5.2일 때. (Win XP / Windows Server 2003)",
   "p": "짙은 색 바탕에서 주황색 강조가 또렷합니다.",
   "c": "어두운 회색이 많아 밝은 환경에서는 답답하게 느껴질 수 있습니다."
  },
  "en": {
   "m": "The Zune theme for Windows XP.",
   "f": "A dark Windows XP style with graphite title bars, white window faces and an orange accent. The Start menu and taskbar are grey, and lit toggles and default buttons are orange.",
   "d": "When the kernel is NT 5.1 or 5.2. (Win XP / Windows Server 2003)",
   "p": "The orange accent stands out well against the dark tones.",
   "c": "The many dark greys can feel heavy in a bright room."
  }
 },
 "brushed": {
  "n": "Brushed Metal",
  "ko": {
   "m": "Mac OS X Panther / Tiger의 긁힌 금속 질감 창.",
   "f": "Old Aqua를 바탕으로 하며, 회색 금속 제목 막대와 긁힌 질감의 창, 흰 본문을 씁니다. Finder와 iTunes의 시절 느낌입니다.",
   "d": "Mac OS X 10.3 Panther / 10.4 Tiger 시절의 Finder와 iTunes 스타일을 재현할 때 선택합니다. 기본값이 아닙니다.",
   "p": "Aqua의 입체감과 금속 질감이 함께 있어 Panther 시절 분위기가 뚜렷합니다.",
   "c": "질감이 장식이라 밝은 환경에서는 회색이 흐리게 보일 수 있습니다."
  },
  "en": {
   "m": "The brushed-steel windows of Mac OS X Panther / Tiger.",
   "f": "Built on Old Aqua: grey brushed-metal title bars, streaked window frames and white content, as in the Finder and iTunes of that time.",
   "d": "For the Finder and iTunes look of Mac OS X 10.3 Panther and 10.4 Tiger. It is not a default.",
   "p": "Aqua depth and brushed metal together give a clear Panther feel.",
   "c": "The texture is decoration, and the grey can look washed out in a bright room."
  }
 },
 "aqua": {
  "n": "Old Aqua",
  "ko": {
   "m": "Mac OS X 10.3 (Panther).",
   "f": "줄무늬 제목 막대, 젤리 버튼, 광택 있는 신호등 창 조절 버튼을 쓰고, 파란 바탕과 입체 메뉴 막대로 Panther 시절의 Aqua 화면을 재현합니다.",
   "d": "클라이언트 기기의 OS가 Mac OS X 10.0 (Cheetah) – Mac OS X 10.3 (Panther)일 때.",
   "p": "입체감과 광택이 강해 Aqua 시절의 개성이 살아 있습니다.",
   "c": "광택과 그림자가 많아 현대 화면에서는 장식이 과하게 보일 수 있습니다."
  },
  "en": {
   "m": "Mac OS X 10.3 (Panther).",
   "f": "Striped title bars, jelly buttons and glossy traffic-light window controls on a blue desktop with a raised menu bar recreate the Panther-era Aqua interface.",
   "d": "When the client OS is Mac OS X 10.0 (Cheetah) – Mac OS X 10.3 (Panther).",
   "p": "Strong depth and gloss capture the Aqua character.",
   "c": "Heavy gloss and shadows can look excessive on modern screens."
  }
 },
 "system6": {
  "n": "System 6",
  "ko": {
   "m": "Apple System 6 (1984–1991) 흑백 UI.",
   "f": "흑백 바둑판 바탕, 줄무늬 창, 반전되는 메뉴 선택, 1비트 창 테두리와 닫기 상자로 초기 Macintosh 화면을 재현합니다.",
   "d": "클라이언트 기기의 OS가 System 1 – Mac OS 7일 때.",
   "p": "색이 적고 단순해서 눈이 편하고 시대 감성이 분명합니다.",
   "c": "색과 장식이 없어 정보를 구분하기 어렵고 현대 콘텐츠와 잘 맞지 않습니다."
  },
  "en": {
   "m": "Apple System 6 (1984–1991) black-and-white UI.",
   "f": "A black-and-white checkerboard desktop, striped windows, inverted menu selection and 1-bit window edges with a close box recreate the early Macintosh screen.",
   "d": "When the client OS is System 1 – Mac OS 7.",
   "p": "Simple, with few colours that are easy on the eyes and a clear period feel.",
   "c": "Without colour or decoration, information is harder to tell apart, and it suits modern content poorly."
  }
 },
 "nextstep": {
  "n": "NeXTSTEP",
  "ko": {
   "m": "NeXT NeXTSTEP 3.x 색 인터페이스.",
   "f": "#555577 바탕, 검은 메뉴 제목, 입체 버튼과 오른쪽 도크 열을 쓰며, 선택한 행은 흰색으로 반전됩니다.",
   "d": "클라이언트 기기의 OS가 NeXTSTEP일 때.",
   "p": "차분한 색과 명확한 입체 버튼으로 작업 화면이 안정적입니다.",
   "c": "밝기가 낮아 장시간 읽기에는 대비가 부족하고, 도크 열은 장식입니다."
  },
  "en": {
   "m": "NeXT NeXTSTEP 3.x colour interface.",
   "f": "A #555577 desktop, black menu titles, bevelled buttons, a dock column on the right, and selected rows that invert to white.",
   "d": "When the client OS is NeXTSTEP.",
   "p": "Calm colours and clear bevelled buttons keep the workspace steady.",
   "c": "Low brightness gives weak contrast for long reading, and the dock column is decorative only."
  }
 },
 "os2": {
  "n": "OS/2",
  "ko": {
   "m": "IBM OS/2 Warp 3 (Presentation Manager).",
   "f": "#CACACA 면, 파란 제목 띠, 위쪽 시스템 바와 점무늬 선택, 입체 테두리로 Warp 3 시절의 화면을 재현합니다.",
   "d": "클라이언트 기기의 OS가 OS/2 Warp 1 – OS/2 Warp 4일 때.",
   "p": "정돈된 면 구성과 선명한 제목 띠로 창을 쉽게 구분할 수 있습니다.",
   "c": "점무늬 바탕과 입체 테두리가 많아 다소 번잡하게 보일 수 있습니다."
  },
  "en": {
   "m": "IBM OS/2 Warp 3 (Presentation Manager).",
   "f": "A #CACACA face, blue title bands, a top system bar and dithered selection, with bevelled edges, recreate the Warp 3 screen.",
   "d": "When the client OS is OS/2 Warp 1 – OS/2 Warp 4.",
   "p": "A neat face layout and clear title bands make windows easy to tell apart.",
   "c": "The dithered background and bevelled edges can look busy."
  }
 },
 "beos": {
  "n": "BeOS",
  "ko": {
   "m": "Be Inc. BeOS R5.",
   "f": "#31659C 바탕에 탭형 제목, 파란 선택 색 #0000B5, 데스크바와 입체 테두리를 씁니다.",
   "d": "클라이언트 기기의 OS가 BeOS DR1 – R5일 때.",
   "p": "탭형 제목과 파란 바탕이 개성 있고, 데스크바로 실행 중인 창을 쉽게 찾습니다.",
   "c": "흰색과 회색이 많아 밋밋하게 느껴질 수 있고 현대 앱 아이콘과 잘 맞지 않습니다."
  },
  "en": {
   "m": "Be Inc. BeOS R5.",
   "f": "Tab-style titles on a #31659C desktop, the blue selection colour #0000B5, a deskbar and bevelled edges.",
   "d": "When the client OS is BeOS DR1 – R5.",
   "p": "Distinctive tab titles and a blue desktop, and the deskbar makes running windows easy to find.",
   "c": "Mostly white and grey, which can feel flat, and it does not match modern app icons."
  }
 },
 "platinum-lavender": {
  "n": "Platinum Lavender",
  "ko": {
   "m": "Mac OS 9 Platinum, 라벤더 강조색.",
   "f": "줄무늬 Copland 창 테두리와 라벤더 강조색, 직각 모서리를 씁니다. Platinum 계열 중 가장 차분합니다.",
   "d": "클라이언트 기기의 OS가 Mac OS 8, Mac OS 9일 때.",
   "p": "차분한 색과 깔끔한 직각 창으로 작업 화면이 편합니다.",
   "c": "강조색이 연해서 버튼과 선택이 잘 안 보일 수 있습니다."
  },
  "en": {
   "m": "Mac OS 9 Platinum with a lavender accent.",
   "f": "Striped Copland window frames with a lavender accent and square corners; the calmest of the Platinum colours.",
   "d": "When the client OS is Mac OS 8 or Mac OS 9.",
   "p": "Calm colours and clean square windows make work comfortable.",
   "c": "The accent is pale, so buttons and selections can be hard to see."
  }
 },
 "platinum-lime": {
  "n": "Platinum Lime",
  "ko": {
   "m": "Mac OS 9 Platinum, 라임 강조색.",
   "f": "같은 Platinum 구조에 라임색 강조와 Copland 창 테두리를 쓰며, 밝은 녹색 버튼과 선택이 특징입니다.",
   "d": "특수한 경우가 아니라면 기본값이 아님.",
   "p": "밝고 생동감 있어 눈에 잘 띕니다.",
   "c": "녹색 강조가 강해 장시간 사용하면 눈이 피로할 수 있습니다."
  },
  "en": {
   "m": "Mac OS 9 Platinum with a lime accent.",
   "f": "Lime accents and Copland window frames within the same Platinum structure, with bright green buttons and selections.",
   "d": "Not the default unless in a special case.",
   "p": "Bright and lively, so it stands out.",
   "c": "The strong green accent can tire the eyes over long use."
  }
 },
 "platinum-magenta": {
  "n": "Platinum Magenta",
  "ko": {
   "m": "Mac OS 9 Platinum, 마젠타 강조색.",
   "f": "같은 Platinum 구조에 마젠타 강조와 Copland 창 테두리를 쓰며, 자주색 선택과 버튼이 특징입니다.",
   "d": "특수한 경우가 아니라면 기본값이 아님.",
   "p": "개성이 뚜렷하고 강조가 분명합니다.",
   "c": "자주색 강조가 많아 화면이 산만하게 보일 수 있습니다."
  },
  "en": {
   "m": "Mac OS 9 Platinum with a magenta accent.",
   "f": "Magenta accents and Copland window frames within the same Platinum structure, with purple selections and buttons.",
   "d": "Not the default unless in a special case.",
   "p": "Distinct character with clear emphasis.",
   "c": "Lots of purple accent can make the screen feel busy."
  }
 },
 "modern": {
  "n": "Modern",
  "ko": {
   "m": "기본 현대 레이아웃(평평한 디자인).",
   "f": "깔끔한 카드와 넉넉한 여백을 쓰는 기본형입니다. 운영체제를 알 수 없을 때 쓰는 기본값입니다.",
   "d": "-",
   "p": "가볍고 모든 기기에서 빠르게 동작하며 읽기 편합니다.",
   "c": "개성이 적어 다른 테마에 비해 밋밋하게 느껴질 수 있습니다."
  },
  "en": {
   "m": "The default modern layout (flat design).",
   "f": "Clean cards and generous spacing; the fallback when the operating system is not recognised.",
   "d": "-",
   "p": "Light and fast on every device, and easy to read.",
   "c": "Little distinctive character, so it can feel plain next to the other themes."
  }
 },
 "modern-aqua": {
  "n": "Mid Aqua",
  "ko": {
   "m": "OS X 10.9 (Mavericks).",
   "f": "광택 있는 Aqua 면, 젤리 신호등 버튼, Mavericks 풍 바탕을 쓰며 창 제목 줄에 입체 버튼이 있습니다.",
   "d": "클라이언트 기기의 OS가 Mac OS X 10.4 (Tiger) – OS X 10.9 (Mavericks)일 때.",
   "p": "Aqua의 입체감과 광택이 살아 있어 시각적으로 풍부합니다.",
   "c": "광택과 그림자가 많아 현대 화면에서는 무겁게 보일 수 있습니다."
  },
  "en": {
   "m": "OS X 10.9 (Mavericks).",
   "f": "Glossy Aqua faces, jelly traffic lights and a Mavericks-style desktop, with raised buttons in the title bars.",
   "d": "When the client OS is Mac OS X 10.4 (Tiger) – OS X 10.9 (Mavericks).",
   "p": "Aqua's depth and gloss come through, making it visually rich.",
   "c": "Gloss and shadows can look heavy on modern screens."
  }
 },
 "modern-aqua-yosemite": {
  "n": "Modern Aqua",
  "ko": {
   "m": "macOS 10.15 (Catalina).",
   "f": "평평하고 반투명한 창과 메뉴 막대, 얇은 시스템 글꼴과 파란 강조를 씁니다. 다크 모드를 지원하고 버전별 지형 배경을 씁니다.",
   "d": "클라이언트 기기의 OS가 OS X 10.10 (Yosemite) – macOS 10.15 (Catalina)일 때.",
   "p": "깔끔하고 현대적이며 다크 모드까지 지원합니다.",
   "c": "반투명 효과 때문에 배경에 따라 대비가 떨어질 수 있습니다."
  },
  "en": {
   "m": "macOS 10.15 (Catalina).",
   "f": "Flat, translucent windows and a menu bar, a thin system face and blue accents, with Dark Mode and a terrain wallpaper per release.",
   "d": "When the client OS is OS X 10.10 (Yosemite) – macOS 10.15 (Catalina).",
   "p": "Clean and modern, with Dark Mode.",
   "c": "Translucency can lower contrast depending on the background."
  }
 },
 "material-1": {
  "n": "Material 1",
  "ko": {
   "m": "Android 5.0–8.1의 기본 디자인 Material 1.",
   "f": "툴바와 강조색은 파란색(#2196F3), 바탕은 #FAFAFA입니다. 회색 입체 버튼과 그림자가 있는 흰 카드, 대화상자를 쓰고, 토글 스위치는 파란 썸과 회색 트랙입니다.",
   "d": "Android 5.0 – 8.1 (Lollipop, Marshmallow, Nougat, Oreo)의 기본 레이아웃입니다.",
   "p": "그림자와 면의 층으로 위계가 분명합니다.",
   "c": "그림자가 진하고 장식이 적어 요즘 디자인에 비해 딱딱하게 보일 수 있습니다."
  },
  "en": {
   "m": "Material Design 1, the default design of Android 5.0–8.1.",
   "f": "Blue toolbar and accent (#2196F3), a #FAFAFA ground, grey raised buttons, white cards and dialogs with shadows, and a blue switch with a grey track.",
   "d": "The default on Android 5.0 – 8.1 (Lollipop, Marshmallow, Nougat, Oreo).",
   "p": "Clear hierarchy from the shadows and layers.",
   "c": "The shadows are heavy and there are few decorations, so it can look stiff beside newer designs."
  }
 },
 "material-2": {
  "n": "Material 2",
  "ko": {
   "m": "Android 9.0–11의 기본 디자인 Material 2.",
   "f": "툴바와 강조색은 보라색(#6200EE), 보조색은 청록색(#03DAC6), 바탕은 #F8F8F8입니다. 보라색 채운 버튼과 모서리가 4px인 흰 카드, 대화상자를 쓰고, 토글 스위치는 연보라 트랙에 보라 썸입니다.",
   "d": "Android 9.0 – 11 (Pie, 10, 11)의 기본 레이아웃입니다.",
   "p": "보라색 강조가 뚜렷하고 모서리와 그림자가 부드러워 누를 곳이 잘 보입니다.",
   "c": "보라색이 많아 무겁게 보일 수 있고, Material 3에 비해 장식이 적습니다."
  },
  "en": {
   "m": "Material Design 2, the default design of Android 9.0–11.",
   "f": "Purple toolbar and primary (#6200EE), teal secondary (#03DAC6), #F8F8F8 ground, purple contained buttons, white cards and dialogs with 4 px corners, and purple switches with a white thumb.",
   "d": "The default on Android 9.0 – 11 (Pie, 10 and 11).",
   "p": "Clear purple accents and soft corners and shadows make the controls easy to find.",
   "c": "A lot of purple can look heavy, and it has fewer decorations than Material 3."
  }
 },
 "material": {
  "n": "Material 3",
  "ko": {
   "m": "Google Material 3 디자인.",
   "f": "연보라 바탕, 알약 모양 버튼, 28px 모서리 면과 보라 스위치를 쓰며, 밑줄이 있는 채운 입력칸이 특징입니다.",
   "d": "Android 12 이상과 버전을 알 수 없는 Android 기기의 기본 레이아웃입니다.",
   "p": "둥글고 부드러워 터치 조작이 편합니다.",
   "c": "보라 계열이 강해 다른 테마와 시각적으로 멀게 느껴질 수 있습니다."
  },
  "en": {
   "m": "Google Material 3 design.",
   "f": "A lavender ground, pill-shaped buttons, 28px-cornered surfaces and purple switches, with filled inputs that have an underline.",
   "d": "The default on Android 12 and later, and on Android devices whose version is unknown.",
   "p": "Soft and rounded, which makes touch easy.",
   "c": "The strong purple can feel distant from the other themes."
  }
 },
 "holo": {
  "n": "Holo",
  "ko": {
   "m": "Android 4.0–4.4의 기본 테마인 Holo Dark.",
   "f": "검은 바탕, 파란 강조색(#33b5e5), 모서리가 2px인 어두운 면과 대문자 버튼을 씁니다. 활성 탭 아래에는 파란 띠가 있고, 설정 창은 ON/OFF 스위치를 씁니다.",
   "d": "Android 4.0 – 4.4의 기본 레이아웃입니다.",
   "p": "검은 바탕에 밝은 글자라 대비가 분명하고, 파란 강조색이 누를 곳을 알려 줍니다.",
   "c": "2010년대 초의 디자인이라 최신 레이아웃에 비해 옛 느낌이 강하고, 장식이 적어 밋밋하게 보일 수 있습니다."
  },
  "en": {
   "m": "Holo Dark, the default theme of Android 4.0–4.4.",
   "f": "Black ground, the Holo blue accent (#33b5e5), dark surfaces with 2 px corners and upper-case buttons. The active tab has a blue strip, and the Settings window uses the Holo ON/OFF switch.",
   "d": "The default on Android 4.0 – 4.4.",
   "p": "Light text on black gives strong contrast, and the blue accent shows what can be pressed.",
   "c": "It is an early-2010s design, so it feels dated beside the newer layouts, and its few decorations can look plain."
  }
 },
 "plastik": {
  "n": "Plastik",
  "ko": {
   "m": "KDE 3.5 Plastik.",
   "f": "파란 바탕, 회색 입체 창 테두리, 제목 띠의 세로 그라데이션과 밝은 그라데이션 작업 표시줄을 씁니다.",
   "d": "KDE 버전 인식 불가함.",
   "p": "입체감이 있어 창의 가장자리가 분명합니다.",
   "c": "옛 KDE 스타일이라 최신 데스크톱에 비해 장식이 많아 보입니다."
  },
  "en": {
   "m": "KDE 3.5 Plastik.",
   "f": "A blue desktop, bevelled grey window frames, vertical gradients in the title bands and a light gradient taskbar.",
   "d": "KDE version cannot be detected.",
   "p": "The bevels make window edges clear.",
   "c": "As an old KDE style it looks busier than current desktops."
  }
 },
 "modern-glass": {
  "n": "Modern Glass",
  "ko": {
   "m": "유리 질감의 반투명 패널.",
   "f": "굴절 효과가 있는 유리 패널, 흐림과 빛 반사를 쓰며, 마우스 움직임에 반응하는 빛이 특징입니다.",
   "d": "특수한 경우가 아니라면 기본값이 아님.",
   "p": "화려하고 입체적인 느낌을 줍니다.",
   "c": "흐림과 굴절 효과가 많아 성능에 부담이 될 수 있고, 복잡한 배경에서는 글자가 잘 안 보일 수 있습니다."
  },
  "en": {
   "m": "Translucent panels with a glass texture.",
   "f": "Glass panels with a refraction effect, blur and light reflections, and light that responds to the mouse.",
   "d": "Not the default unless in a special case.",
   "p": "Rich and three-dimensional.",
   "c": "Blur and refraction cost performance, and text can be hard to read on busy backgrounds."
  }
 },
 "aero": {
  "n": "Aero",
  "ko": {
   "m": "Windows 7 Aero.",
   "f": "유리 제목 띠와 반투명 창, 부드러운 그림자와 빛을 쓰며, 시작 버튼과 작업 표시줄에도 유리 질감이 들어갑니다.",
   "d": "커널이 NT 6.0, NT 6.1일 때. (Windows Vista / Windows 7 / Windows Server 2008 / Windows Server 2008 R2)",
   "p": "부드럽고 세련된 느낌이 강합니다.",
   "c": "투명 효과가 많아 배경이 복잡하면 글자가 흐려 보일 수 있습니다."
  },
  "en": {
   "m": "Windows 7 Aero.",
   "f": "Glass title bands and translucent windows with soft shadows and light, and glass textures on the Start button and the taskbar.",
   "d": "When the kernel is NT 6.0 or NT 6.1. (Windows Vista / Windows 7 / Windows Server 2008 / Windows Server 2008 R2)",
   "p": "Soft and polished.",
   "c": "Heavy transparency can blur text on busy backgrounds."
  }
 },
 "breeze": {
  "n": "Breeze",
  "ko": {
   "m": "KDE Breeze.",
   "f": "평평한 회색 면과 파란 강조, 둥근 모서리, 얇은 테두리와 단순한 KDE 스타일 버튼을 씁니다.",
   "d": "KDE 버전 인식 불가함.",
   "p": "단정하고 가벼우며 강조색이 명확합니다.",
   "c": "개성이 적어 평범하게 보일 수 있습니다."
  },
  "en": {
   "m": "KDE Breeze.",
   "f": "Flat grey faces with blue accents, rounded corners, thin borders and simple KDE-style buttons.",
   "d": "KDE version cannot be detected.",
   "p": "Neat, light, and with clear accent colours.",
   "c": "Little character, so it can look ordinary."
  }
 },
 "fluent": {
  "n": "Fluent",
  "ko": {
   "m": "Windows 10 1903 – 22H2의 아크릴 반투명 창.",
   "f": "흐린 배경이 비쳐 보이는 반투명 아크릴 표면과 파란 강조색을 쓰는 Windows 10 스타일입니다. 창은 흰색이고 단추와 토글은 평평하며, 닫기 단추만 호버 때 빨간색이 됩니다.",
   "d": "Windows 10 1903(빌드 18362) 이상이거나 빌드를 알 수 없을 때 기본값입니다.",
   "p": "익숙한 Windows 10 느낌이고, 아크릴 블러로 배경과 층이 자연스럽게 나뉩니다.",
   "c": "블러가 많아서 오래된 기기에서는 무겁게 느껴질 수 있습니다."
  },
  "en": {
   "m": "The acrylic, translucent windows of Windows 10 1903 – 22H2.",
   "f": "A Windows 10 style with translucent acrylic surfaces that blur what is behind them, and a blue accent. Windows are white, buttons and toggles are flat, and only the close box turns red on hover.",
   "d": "The default on Windows 10 1903 (build 18362) and later, and when the build is not known.",
   "p": "Familiar Windows 10 feel; the acrylic blur separates the layers naturally.",
   "c": "The blur costs more on older hardware and can feel heavy there."
  }
 },
 "flatmetro": {
  "n": "Flat Metro",
  "ko": {
   "m": "Windows 8 / 8.1 시작 화면의 평평한 타일.",
   "f": "남색 배경과 단색으로 채운 직사각형 타일, 얇은 가벼운 글꼴을 쓰는 Windows 8 / 8.1 스타일입니다. 둥근 모서리와 그림자가 없고 강조색은 파란색과 주황색입니다.",
   "d": "Windows 8 또는 8.1일 때 기본값입니다. (NT 6.2 / 6.3)",
   "p": "단순하고 빠르며, 타일 색으로 구역이 잘 구분됩니다.",
   "c": "그림자와 질감이 없어서 옛 Windows 스타일에 익숙하면 밋밋하게 느껴질 수 있습니다."
  },
  "en": {
   "m": "The flat tiles of the Windows 8 / 8.1 Start screen.",
   "f": "A Windows 8 / 8.1 style with a navy background, solid rectangular tiles and a thin light typeface. No rounded corners or shadows; the accents are blue and orange.",
   "d": "The default on Windows 8 or 8.1. (NT 6.2 / 6.3)",
   "p": "Simple and fast, and the tile colours separate the areas clearly.",
   "c": "Without shadows or texture it can feel plain to anyone used to older Windows styles."
  }
 },
  "neumorphism": {
  "n": "Neumorphism",
  "ko": {
   "m": "같은 색 면이 빛과 그림자로 솟아오르거나 눌린 듯 보이는 부드러운 화면.",
   "f": "배경과 같은 색의 면에 밝은 그림자(왼쪽 위)와 어두운 그림자(오른쪽 아래)를 줘서 입체처럼 보이게 한 뉴모피즘 스타일입니다. 모서리는 둥글고, 눌린 칸은 안쪽 그림자로 표현합니다. 강조색은 파란색, 경고색은 빨간색입니다.",
   "d": "자동으로 고르지 않습니다. 설정에서 레이아웃을 직접 고릅니다.",
   "p": "부드럽고 차분한 인상이며, 버튼과 창이 화면에서 떠 있는 듯 보입니다.",
   "c": "그림자 대비가 약해서 경계가 잘 안 보일 수 있고, 글자 대비도 낮아서 읽기 불편할 수 있습니다."
  },
  "en": {
   "m": "A soft screen of one colour, with surfaces that look raised or pressed by light and shadow.",
   "f": "A Neumorphism style: the surfaces take the page colour with a light shadow at the top left and a dark one at the bottom right, so they look raised. The corners are rounded, and pressed controls use an inset shadow. Blue is the accent, red is for alerts.",
   "d": "Not chosen automatically. Pick it under Settings, Layout.",
   "p": "Soft and calm, and the buttons and windows look as if they float above the page.",
   "c": "The shadows have little contrast, so edges can be hard to see, and the low text contrast can make reading tiring."
  }
 },
 "flat": {
  "n": "Flat",
  "ko": {
   "m": "Windows 8/10 평면 디자인.",
   "f": "평평한 색 면과 얇은 선, 강조색 막대와 넉넉한 여백을 쓰며, 그림자 없는 깔끔한 버튼이 특징입니다.",
   "d": "커널 버전이 NT 6.2 – NT 10.0 (Windows 8 – Windows 10 / Windows Server 2016 / 2019 / 2022)",
   "p": "단순하고 깔끔해서 정보를 쉽게 구분할 수 있습니다.",
   "c": "입체감이 적어 버튼이 덜 눈에 띌 수 있습니다."
  },
  "en": {
   "m": "Windows 8/10 flat design.",
   "f": "Flat colour faces and thin lines, accent bars and generous spacing, with clean buttons and no shadows.",
   "d": "When the kernel version is NT 6.2 – NT 10.0 (Windows 8 – Windows 10 / Windows Server 2016 / 2019 / 2022)",
   "p": "Simple and clean, so information is easy to tell apart.",
   "c": "Little depth, so buttons can be less obvious."
  }
 },
 "adwaita": {
  "n": "Adwaita",
  "ko": {
   "m": "GNOME Adwaita.",
   "f": "회색 헤더바, 둥근 버튼, 파란 스위치와 선택을 쓰며, 깔끔한 GNOME 스타일 창입니다.",
   "d": "GNOME.",
   "p": "차분하고 정돈된 느낌이며 읽기 편합니다.",
   "c": "강조가 약해 중요한 요소를 찾기 어려울 때가 있습니다."
  },
  "en": {
   "m": "GNOME Adwaita.",
   "f": "Grey header bars, rounded buttons, blue switches and selections, in a clean GNOME-style window.",
   "d": "GNOME.",
   "p": "Calm, orderly, and easy to read.",
   "c": "Weak emphasis, so key elements can be hard to find."
  }
 },
 "mica": {
  "n": "Mica",
  "ko": {
   "m": "Windows 11 Mica.",
   "f": "은은한 반투명 바탕, 둥근 창 모서리, 얇은 테두리와 파란 강조 색을 씁니다.",
   "d": "커널 버전이 NT 10.0 (Windows 10X / Windows 11 / Windows Server 2025)",
   "p": "차분하고 현대적이며 창이 배경에서 자연스럽게 구분됩니다.",
   "c": "반투명 바탕이 약해서 창이 배경과 비슷하게 보일 수 있습니다."
  },
  "en": {
   "m": "Windows 11 Mica.",
   "f": "A subtle translucent backdrop, rounded window corners, thin borders and blue accent colours.",
   "d": "When the kernel version is NT 10.0 (Windows 10X / Windows 11 / Windows Server 2025)",
   "p": "Calm and modern, and the windows separate naturally.",
   "c": "The translucent backdrop is faint, so windows can look close to the background."
  }
 },
 "oxygen": {
  "n": "Oxygen",
  "ko": {
   "m": "KDE 4 Oxygen.",
   "f": "입체 그라데이션 버튼과 파란 강조, 부드러운 창 테두리와 밝은 회색 면을 씁니다.",
   "d": "KDE 버전 인식 불가함.",
   "p": "입체감이 있어 버튼이 잘 보입니다.",
   "c": "그라데이션이 많아 조금 무겁게 느껴질 수 있습니다."
  },
  "en": {
   "m": "KDE 4 Oxygen.",
   "f": "Bevelled gradient buttons with blue accents, soft window borders and light grey faces.",
   "d": "KDE version cannot be detected.",
   "p": "The bevels make buttons easy to see.",
   "c": "Many gradients can feel a little heavy."
  }
 },
 "sequoia": {
  "n": "Sequoia",
  "ko": {
   "m": "macOS 15 (Sequoia).",
   "f": "밝은 유리 메뉴 막대와 창, 둥근 창 모서리와 부드러운 그림자, 신호등 창 버튼을 씁니다.",
   "d": "클라이언트 기기의 OS가 macOS 11 (Big Sur) – macOS 15 (Sequoia)일 때.",
   "p": "깔끔하고 부드러우며 현대 macOS 느낌이 강합니다.",
   "c": "밝은 바탕에서는 유리 효과가 약하게 보일 수 있습니다."
  },
  "en": {
   "m": "macOS 15 (Sequoia).",
   "f": "A light glass menu bar and windows, rounded corners, soft shadows and traffic-light window buttons.",
   "d": "When the client OS is macOS 11 (Big Sur) – macOS 15 (Sequoia).",
   "p": "Clean, soft, and strongly modern macOS.",
   "c": "On light backgrounds the glass effect can look weak."
  }
 },
 "liquid": {
  "n": "Liquid Glass",
  "ko": {
   "m": "macOS 26 (Tahoe) 이후의 Liquid Glass.",
   "f": "굴절되는 유리 창, 빛 반사와 큰 둥근 모서리를 쓰며, 마우스 움직임에 따라 빛이 움직입니다.",
   "d": "클라이언트 기기의 OS가 macOS 26 (Tahoe), macOS 27 (Golden Gate)일 때.",
   "p": "화려하고 입체적인 현대 macOS 느낌이 강합니다.",
   "c": "효과가 많아 성능에 부담이 될 수 있고, 배경에 따라 대비가 달라집니다."
  },
  "en": {
   "m": "Liquid Glass from macOS 26 (Tahoe) onwards.",
   "f": "Refracting glass windows, light reflections and large rounded corners, with light that moves as the mouse moves.",
   "d": "When the client OS is macOS 26 (Tahoe) or macOS 27 (Golden Gate).",
   "p": "Rich and three-dimensional, with a strong modern macOS feel.",
   "c": "The many effects can cost performance, and contrast changes with the background."
  }
 },
  "neobrutalism": {
  "n": "Neobrutalism",
  "ko": {
   "m": "굵은 검정 테두리와 번짐 없는 딱딱한 그림자, 원색 블록으로 구조를 드러내는 화면.",
   "f": "모든 면에 3px 검정 테두리와 흐림 없는 오프셋 그림자를 주고, 카드마다 노랑·분홍·청록·파랑·주황 원색 블록을 번갈아 씁니다. 제목은 굵은 산세리프로 크게 세우고, 버튼은 누르면 그림자만큼 아래로 눌리는 움직임을 보입니다. 배경은 크림색 모눈입니다.",
   "d": "자동으로 고르지 않습니다. 설정에서 레이아웃을 직접 고릅니다.",
   "p": "정보 구조가 한눈에 보이고, 색과 선이 뚜렷해 시선을 빠르게 끕니다.",
   "c": "강한 색과 굵은 선이 많아 화면이 시끄럽게 느껴질 수 있고, 장식이 많아 긴 글을 읽기는 불편할 수 있습니다."
  },
  "en": {
   "m": "Thick black outlines and hard, unblurred shadows over blocks of primary colour, which make the structure of the page plain.",
   "f": "Every surface has a 3 px black outline and a hard offset shadow with no blur. Cards alternate between yellow, pink, cyan, blue and orange blocks, headings are heavy sans-serif, and buttons press down by their shadow when clicked. The page is cream with a faint grid, and yellow marks the primary action.",
   "d": "Not chosen automatically. Pick it under Settings, Layout.",
   "p": "The structure and the actions are easy to find at a glance, and the strong colours keep the page lively.",
   "c": "Many strong colours and thick lines can feel loud, and long passages of text are tiring to read."
  }
 },
  "bento": {
  "n": "Bento Grid",
  "ko": {
   "m": "모서리가 둥근 타일을 모듈형 격자에 배치한 화면. 핵심 항목은 2×2 큰 타일, 나머지는 1×1 작은 타일로 나눕니다.",
   "f": "타일 사이 간격, 안쪽 여백, 모서리 곡률을 모두 같은 값으로 맞췄습니다. 색은 연두빛 강조색 하나만 쓰고, 그림자는 얇게 둡니다. 기능과 네트워킹 섹션만 벤토 격자로 바뀌고, 서술형 섹션은 기본 배치를 유지합니다. 좁은 화면에서는 한 열로 바뀌지만, 큰 타일이 항상 맨 위에 옵니다.",
   "d": "자동으로 고르지 않습니다. 설정에서 레이아웃을 직접 고릅니다.",
   "p": "정보마다 칸이 나뉘어 있어 훑어보기 쉽고, 가장 중요한 항목이 먼저 눈에 들어옵니다.",
   "c": "칸 구획에 기대므로 항목 수가 적으면 빈칸이 생기고, 긴 글을 담으면 칸이 답답해질 수 있습니다."
  },
  "en": {
   "m": "A page of rounded tiles on a modular grid. The key item takes a 2x2 tile and supporting items take 1x1 tiles.",
   "f": "Gaps, inner padding and corner radius use one value each everywhere. One soft green accent is the only colour, and shadows stay thin. Only the Features and Networking sections become a bento grid; narrative sections keep their default layout. On narrow screens the grid becomes one column, and the key tile always stays on top.",
   "d": "Not chosen automatically. Pick it under Settings, Layout.",
   "p": "Each piece of information sits in its own tile, so the page is easy to scan and the most important item comes first.",
   "c": "It relies on tiles to divide content, so a section with few items leaves gaps, and long text makes a tile feel cramped."
  }
  }
};
  MW.themeGuideText = { TEXT, L };
})();
