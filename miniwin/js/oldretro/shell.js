/* OldRetro text-mode shell: the DOS-blue "text mode" screen that shows the page's sections, its boot animation,
   page scrolling and the enter/exit logic. Settings and the BIOS screen live in settings.js; the "old"/"retro" key
   buffer and the restore-on-load step are in boot.js. Shared pieces are exported on window.MiniWin.oldretro. */
(()=>{
  const MW=(window.MiniWin=window.MiniWin||{});
  const body=document.body;
  const reduceMotionNow=()=>!!(window.miniwinReduceMotion&&window.miniwinReduceMotion());
  const SECTION_LABELS={home:'HOME',about:'ABOUT',features:'FEATURES',build:'BUILD',networking:'NETWORKING',download:'DOWNLOAD'};
  let screenEl=null,bootEl=null,bootTextEl=null,bodyEl=null,menubarEl=null,statusEl=null;
  let built=false,bootTimer=null,resizeHandler=null,keyBlocker=null;

  function isTouchDevice(){
    return window.matchMedia('(hover: none), (pointer: coarse)').matches;
  }

  function positionOverlay(){
    if(!screenEl)return;
    const header=document.querySelector('body > header.top');
    if(header)screenEl.style.top=header.getBoundingClientRect().height+'px';
  }

  function buildScreen(){
    if(built)return;
    screenEl=document.createElement('div');
    screenEl.id='oldretroScreen';
    screenEl.innerHTML=
      '<div class="or-boot" id="orBoot"><pre id="orBootText"></pre></div>'+
      '<div class="or-titlebar">MINIWIN.EXE \u2014 TEXT MODE SHELL (80386, 640K CONV, 3072K EXT)</div>'+
      '<div class="or-menubar" id="orMenubar"></div>'+
      '<div class="or-body" id="orBody" tabindex="0"></div>'+
      '<div class="or-statusbar" id="orStatus"></div>'+
      '<div class="or-pagectrl"><button type="button" id="orPageUp">\u25b2 PAGE UP</button><button type="button" id="orPageDown">\u25bc PAGE DOWN</button></div>';
    document.body.appendChild(screenEl);
    bootEl=screenEl.querySelector('#orBoot');
    bootTextEl=screenEl.querySelector('#orBootText');
    bodyEl=screenEl.querySelector('#orBody');
    menubarEl=screenEl.querySelector('#orMenubar');
    statusEl=screenEl.querySelector('#orStatus');
    bodyEl.style.outline='none';
    screenEl.querySelector('#orPageUp').addEventListener('click',()=>pageScroll(-1));
    screenEl.querySelector('#orPageDown').addEventListener('click',()=>pageScroll(1));
    built=true;
  }

  function textOf(el){return el?el.textContent.trim():'';}

  function collectSectionParts(section){
    const parts=[];
    if(section.id!=='home'){
      section.querySelectorAll('h1,h2').forEach(h=>{const t=textOf(h);if(t)parts.push({tag:'h',text:t});});
    }
    const lead=section.querySelector('.hero-grid p, .head p, .section-head .sub');
    if(lead){const t=textOf(lead);if(t)parts.push({tag:'p',text:t});}
    const facts=[...section.querySelectorAll('.fact')].map(f=>{
      const s=textOf(f.querySelector('strong')),sm=textOf(f.querySelector('small'));
      return s+(sm?'  \u2014 '+sm:'');
    }).filter(Boolean);
    if(facts.length)parts.push({tag:'p',text:facts.join('\n')});
    section.querySelectorAll('.card').forEach(c=>{
      const badge=textOf(c.querySelector('.badge')),h3=textOf(c.querySelector('h3')),p=textOf(c.querySelector('p'));
      let line=(badge?'['+badge+'] ':'')+h3;
      if(p)line+='\n  '+p;
      if(line.trim())parts.push({tag:'p',text:line});
    });
    section.querySelectorAll('.terminal pre').forEach(pre=>{
      const t=textOf(pre);
      if(t)parts.push({tag:'pre',text:t});
    });
    section.querySelectorAll('.note').forEach(n=>{
      const t=textOf(n);
      if(t)parts.push({tag:'p',text:t});
    });
    return parts;
  }

  function renderShellContent(){
    if(!bodyEl)return;
    bodyEl.innerHTML='';
    const sections=[...document.querySelectorAll('main section[id]')];
    sections.forEach((section,i)=>{
      const win=document.createElement('div');
      win.className='or-window';
      win.id='or-sec-'+section.id;
      const title=document.createElement('div');
      title.className='or-win-title';
      title.textContent=(i+1)+'. '+(SECTION_LABELS[section.id]||section.id.toUpperCase());
      win.appendChild(title);
      if(section.id==='home'){
        const logo=document.createElement('div');
        logo.className='or-hero-logo';
        logo.textContent='M I N I W I N';
        win.appendChild(logo);
        const tag=textOf(section.querySelector('.tag'));
        if(tag){
          const t=document.createElement('div');
          t.className='or-hero-tag';
          t.textContent=tag;
          win.appendChild(t);
        }
      }
      const winBody=document.createElement('div');
      winBody.className='or-win-body';
      collectSectionParts(section).forEach(part=>{
        const el=document.createElement(part.tag==='pre'?'pre':'p');
        el.textContent=part.text;
        winBody.appendChild(el);
      });
      win.appendChild(winBody);
      const links=[...section.querySelectorAll('.actions a')];
      if(links.length){
        const wrap=document.createElement('div');
        wrap.className='or-win-links';
        links.forEach(a=>{
          const link=document.createElement('a');
          link.href=a.getAttribute('href');
          link.textContent=textOf(a);
          if(a.target)link.target=a.target;
          if(a.hasAttribute('rel'))link.rel=a.getAttribute('rel');
          wrap.appendChild(link);
        });
        win.appendChild(wrap);
      }
      bodyEl.appendChild(win);
    });
    const footer=document.querySelector('body > footer');
    if(footer){
      const win=document.createElement('div');
      win.className='or-window';
      const title=document.createElement('div');
      title.className='or-win-title';
      title.textContent='SYSTEM';
      win.appendChild(title);
      const winBody=document.createElement('div');
      winBody.className='or-win-body';
      const p=document.createElement('p');
      p.textContent=textOf(footer).replace(/\s+/g,' ');
      winBody.appendChild(p);
      win.appendChild(winBody);
      bodyEl.appendChild(win);
    }
  }

  function renderMenubar(){
    if(!menubarEl)return;
    menubarEl.innerHTML='';
    [...document.querySelectorAll('main section[id]')].forEach((section,i)=>{
      const btn=document.createElement('button');
      btn.type='button';
      btn.textContent='F'+(i+1)+' '+(SECTION_LABELS[section.id]||section.id.toUpperCase());
      btn.addEventListener('click',()=>{
        const target=document.getElementById('or-sec-'+section.id);
        if(target&&bodyEl)bodyEl.scrollTop=target.offsetTop-10;
      });
      menubarEl.appendChild(btn);
    });
  }

  const BOOT_LINES=[
    'Award Modular BIOS v4.51PG, An Energy Star Ally',
    'Copyright (C) 1984-96, Award Software, Inc.',
    '',
    'MINIWIN SYSTEMS INC.',
    '80386DX CPU at 33MHz',
    'Memory Test : 4096K OK',
    '',
    'Detecting Primary Master ... MINIWIN-IDE 40MB',
    'Detecting Primary Slave  ... None',
    'Detecting Floppy Drive A: ... 1.44M',
    '',
    'MINIWIN Bootstrap Loader v1.1',
    'Loading MINIWIN.SYS ......... OK',
    'Loading DISPLAY.CLI ......... OK',
    'Loading MOUSE.DRV ........... skipped (keyboard only)',
    '',
    'Starting text-mode shell...',
    '',
    'C:\\MINIWIN>RUN SETUP.EXE'
  ];

  /* Note on BOOTSTRA.386 (github.com/kristopolous/BOOTSTRA.386): its official loading-cursor
     animation (and the standalone 386-animation package derived from it) is built to run once,
     tied to the page's initial load event, revealing <body> when that single pass finishes.
     Calling it again later — e.g. on a keypress, long after "load" has already fired — leaves
     it waiting for a reveal trigger that never comes, so the screen gets stuck. That's exactly
     what produced the stuck blue screen. Rather than fight that mismatch, the BIOS/boot text
     below reproduces the same DOS-blue, monospace 80386 boot aesthetic directly, deterministically,
     with no dependency on any external script's load timing.
  */
  function playBoot(cb){
    bootTextEl.textContent='';
    bootEl.style.display='block';
    let i=0;
    const step=()=>{
      if(i>=BOOT_LINES.length){
        bootTimer=setTimeout(()=>{
          bootEl.style.display='none';
          cb();
        },320);
        return;
      }
      bootTextEl.textContent+=BOOT_LINES[i]+'\n';
      bootEl.scrollTop=bootEl.scrollHeight;
      i++;
      bootTimer=setTimeout(step,BOOT_LINES[i-1]===''?45:75);
    };
    step();
  }

  function pageScroll(dir){
    if(!bodyEl)return;
    bodyEl.scrollTop+=bodyEl.clientHeight*0.9*dir;
  }

  function lockScroll(){
    if(isTouchDevice())return;
    bodyEl.classList.add('or-locked');
    keyBlocker=(e)=>{
      if(e.key==='PageUp'){e.preventDefault();pageScroll(-1);}
      else if(e.key==='PageDown'){e.preventDefault();pageScroll(1);}
    };
    document.addEventListener('keydown',keyBlocker);
  }

  function unlockScroll(){
    if(bodyEl)bodyEl.classList.remove('or-locked');
    if(keyBlocker){document.removeEventListener('keydown',keyBlocker);keyBlocker=null;}
  }

  /* The header label follows the saved preference, not just the current mode:
     once OldRetro is the chosen retro flavour it stays "OldRetro" even while Modern is showing. */
  function setToggleLabel(){
    if(typeof window.miniwinSyncLabels==='function')window.miniwinSyncLabels();
  }

  function persistOldRetroDefault(active){
    try{ localStorage.setItem('miniwin-oldretro', active?'1':'0'); }catch(e){}
    setToggleLabel();
  }

  function enterOldRetro(opts){
    opts=opts||{};
    if(body.classList.contains('modern-mode')||body.classList.contains('oldretro-mode'))return;
    /* Drop the previous layout's look first. Its body classes (system6-mode, platinum-mode, luna-mode, aqua-mode ...)
       would otherwise keep styling the menu bar and the Settings corners in OldRetro. apply(..., false) changes only
       the classes, not the saved layout, so leaving OldRetro still returns to the layout that was chosen before. */
    if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle('retro',false);
    buildScreen();
    renderShellContent();
    renderMenubar();
    statusEl.textContent=isTouchDevice()
      ?'SWIPE TO SCROLL \u00b7 TYPE "RETRO" TO RETURN TO GUI MODE'
      :'PAGE UP / PAGE DOWN TO SCROLL \u00b7 TYPE "RETRO" TO RETURN TO GUI MODE';
    body.classList.add('oldretro-mode');
    document.documentElement.classList.add('oldretro-mode');
    setToggleLabel(true);
    if(styleToggleBtn){styleToggleBtn.setAttribute('aria-pressed','false');styleToggleBtn.setAttribute('data-theme','retro');}
    persistOldRetroDefault(true);
    refreshSettings();
    positionOverlay();
    resizeHandler=positionOverlay;
    window.addEventListener('resize',resizeHandler);
    bodyEl.scrollTop=0;
    if(opts.skipBoot||reduceMotionNow()){
      bootEl.style.display='none';
      lockScroll();
    }else{
      playBoot(()=>{
        lockScroll();
        bodyEl.focus({preventScroll:true});
      });
    }
  }

  function exitOldRetro(keepPref){
    if(!body.classList.contains('oldretro-mode'))return;
    if(bootTimer)clearTimeout(bootTimer);
    unlockScroll();
    if(resizeHandler){window.removeEventListener('resize',resizeHandler);resizeHandler=null;}
    body.classList.remove('oldretro-mode');
    document.documentElement.classList.remove('oldretro-mode');
    if(styleToggleBtn){styleToggleBtn.setAttribute('aria-pressed','false');styleToggleBtn.setAttribute('data-theme','retro');}
    if(keepPref)setToggleLabel();else persistOldRetroDefault(false);
    refreshSettings();
  }

  /* defined by settings.js (loaded next); a no-op until then */
  const refreshSettings=()=>{if(MW.oldretro.refreshSettings)MW.oldretro.refreshSettings();};
  const styleToggleBtn=document.getElementById('styleToggle');
  window.miniwinExitOldRetro=exitOldRetro;
  window.miniwinEnterOldRetro=function(opts){enterOldRetro(opts)};


  MW.oldretro=Object.assign(MW.oldretro||{},{
    reduceMotionNow,
    isBuilt:()=>built,
    renderShellContent,renderMenubar,
    persistOldRetroDefault,enterOldRetro,exitOldRetro
  });
})();
