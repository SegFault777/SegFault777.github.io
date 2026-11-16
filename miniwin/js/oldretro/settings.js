/* Settings window (gear button) and the BIOS-style settings screen shown in OldRetro:
   layout list, language, Munhwaeo default, reduce motion, the Retro/OldRetro help popup and the Save & Exit prompt.
   Depends on oldretro/shell.js and oldretro/settings-text.js. */
(()=>{
  const MW=(window.MiniWin=window.MiniWin||{});
  const body=document.body;
  const {reduceMotionNow,persistOldRetroDefault,enterOldRetro,exitOldRetro,SETTINGS_I18N}=MW.oldretro;
  let settingsMotionToggleEl=null,settingsMotionLabelEl=null,settingsMotionStateEl=null,biosMotionItemEl=null;
  function settingsT(){
    const lang=window.miniwinLanguage||'en';
    const base=SETTINGS_I18N[currentSettingsLang()];
    const tr=(window.I18N&&window.I18N[lang])||{};
    const out=Object.assign({},base);
    Object.keys(base).forEach(k=>{const v=tr['set_'+k];if(typeof v==='string'&&v)out[k]=v;});
    return out;
  }
  function currentSettingsLang(){
    const l=window.miniwinLanguage||'en';
    return l.indexOf('ko')===0?'ko':'en';
  }

  let settingsOverlay=null,settingsBuilt=false,settingsPanelEl=null,settingsTitleEl=null,
      settingsModeLabelEl=null,settingsLayoutSel=null,
      settingsHelpBtn=null,settingsHelpPop=null,settingsHelpTitleEl=null,settingsDiffPanel=null,settingsKpToggle=null,settingsKpLabelEl=null,settingsHelpKeyHandler=null,settingsEscHandler=null,settingsKpHelpBtn=null,settingsKpHelpBody=null,helpKind=null,
      biosItemEl=null,biosHelpEl=null,biosKeysEl=null,biosPopupEl=null,
      biosOptRetroEl=null,biosOptOldRetroEl=null,biosOptGlassEl=null,biosOptAeroEl=null,biosOptBreezeEl=null,biosOptModernEl=null,biosOptModernAquaEl=null,biosOptModernAquaYosemiteEl=null,biosOptMaterialEl=null,biosOptLunaEl=null,biosOptRoyaleEl=null,biosOptZuneEl=null,biosOptFlatEl=null,biosOptFlatMetroEl=null,biosOptFluentEl=null,biosOptAdwaitaEl=null,biosOptAquaEl=null,biosOptBrushedEl=null,biosOptMicaEl=null,biosOptOxygenEl=null,biosOptSequoiaEl=null,biosOptLiquidEl=null,biosKpItemEl=null,biosPopupKeyHandler=null,biosHighlight='oldretro';

  let biosExitEl=null,biosExitSaveEl=null,biosExitCancelEl=null,biosExitKeyHandler=null,
      biosExitHighlight='save',lastPointerType=null,biosPrevTab=null;
  const isOldRetroNow=()=>body.classList.contains('oldretro-mode');
  /* touch users have no Esc key: tapping outside the BIOS window opens the same Save & Exit prompt */
  const touchLike=()=>lastPointerType==='touch'||(lastPointerType===null&&window.matchMedia('(hover: none)').matches);

  /* The switches show the saved choice (what the header label says), not just the mode currently on screen. */
  function prefOldRetro(){try{return localStorage.getItem('miniwin-oldretro')==='1'}catch(e){return body.classList.contains('oldretro-mode')}}
  function variantPref(){
    let v=null;try{v=localStorage.getItem('miniwin-modern-variant')}catch(e){}
    if(!['modern','modern-aqua','modern-aqua-yosemite','material','plastik','modern-glass','aero','breeze','flat','flatmetro','fluent','adwaita','mica','oxygen','sequoia','liquid'].includes(v))v=typeof window.miniwinPlatformDefault==='function'?window.miniwinPlatformDefault():'modern';
    return v;
  }
  function prefGlass(){return variantPref()==='modern-glass'}
  function prefAero(){return variantPref()==='aero'}
  function prefBreeze(){return variantPref()==='breeze'}
  /* the Layout dropdown shows the layout that is on screen right now */
  function currentLayout(){
    if(body.classList.contains('oldretro-mode'))return 'oldretro';
    if(body.classList.contains('luna-mode'))return 'luna';
    if(body.classList.contains('royale-mode'))return 'royale';
    if(body.classList.contains('zune-mode'))return 'zune';
    if(body.classList.contains('aqua-mode'))return 'aqua';
    if(body.classList.contains('brushed-mode'))return 'brushed';
    if(body.classList.contains('system6-mode'))return 'system6';
    if(body.classList.contains('nextstep-mode'))return 'nextstep';
    if(body.classList.contains('os2-mode'))return 'os2';
    if(body.classList.contains('beos-mode'))return 'beos';
    if(body.classList.contains('platinum-mode'))return body.classList.contains('platinum-lime')?'platinum-lime':body.classList.contains('platinum-magenta')?'platinum-magenta':'platinum-lavender';
    if(!body.classList.contains('modern-mode'))return 'retro';
    return body.classList.contains('modern-aqua-yosemite-mode')?'modern-aqua-yosemite':body.classList.contains('plastik-mode')?'plastik':body.classList.contains('material-mode')?'material':body.classList.contains('modern-aqua-mode')?'modern-aqua':body.classList.contains('modern-glass-mode')?'modern-glass':body.classList.contains('aero-mode')?'aero':body.classList.contains('breeze-mode')?'breeze':body.classList.contains('flat-mode')?'flat':body.classList.contains('flatmetro-mode')?'flatmetro':body.classList.contains('fluent-mode')?'fluent':body.classList.contains('adwaita-mode')?'adwaita':body.classList.contains('mica-mode')?'mica':body.classList.contains('oxygen-mode')?'oxygen':body.classList.contains('sequoia-mode')?'sequoia':body.classList.contains('liquid-mode')?'liquid':'modern';
  }
  function syncSettingsToggle(){
    syncMotionUI();
    if(settingsLayoutSel)settingsLayoutSel.value=currentLayout();
    if(settingsKpToggle){
      let on=false;try{on=localStorage.getItem('miniwin-kp-default')==='1'}catch(e){}
      settingsKpToggle.setAttribute('aria-pressed',on?'true':'false');
      const kpStateEl=settingsOverlay.querySelector('#settingsKpState');
      if(kpStateEl)kpStateEl.textContent=settingsT()[on?'on':'off'];
    }
  }

  function syncMotionUI(){
    const on=reduceMotionNow(),t=settingsT();
    if(settingsMotionToggleEl)settingsMotionToggleEl.setAttribute('aria-pressed',on?'true':'false');
    if(settingsMotionStateEl)settingsMotionStateEl.textContent=t[on?'on':'off'];
    if(settingsMotionLabelEl)settingsMotionLabelEl.textContent=t.motion;
  }
  function setMotion(on){
    if(typeof window.miniwinSetReduceMotion==='function')window.miniwinSetReduceMotion(on);
    syncMotionUI();
    if(settingsBuilt)renderBiosText();
  }
  function setKpDefault(on){
    try{localStorage.setItem('miniwin-kp-default',on?'1':'0')}catch(e){}
    const cur=window.miniwinLanguage;
    if(on&&cur==='ko')setLanguage('ko-kp');
    else if(!on&&cur==='ko-kp')setLanguage('ko');
    syncSettingsToggle();
  }

  function renderHelpPop(){
    if(!settingsHelpPop)return;
    const t=settingsT();
    const kp=helpKind==='kp',glass=helpKind==='glass';
    settingsHelpTitleEl.textContent=glass?t.glass:kp?t.kpDefault:t.diffBtn;
    settingsDiffPanel.hidden=kp||glass;
    settingsKpHelpBody.hidden=!kp;
    const gh=settingsHelpPop.querySelector('#settingsGlassHelpBody'); if(gh){gh.textContent=t.glassHelp;gh.hidden=!glass;}
  }

  function openHelpPop(kind){
    if(!settingsHelpPop)return;
    helpKind=kind||'mode';
    renderHelpPop();
    settingsHelpPop.hidden=false;
    const opener=helpKind==='kp'?settingsKpHelpBtn:settingsHelpBtn; opener.setAttribute('aria-expanded','true');
    settingsHelpKeyHandler=(e)=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const b=helpKind==='kp'?settingsKpHelpBtn:settingsHelpBtn;closeHelpPop();if(b)b.focus({preventScroll:true});}
    };
    document.addEventListener('keydown',settingsHelpKeyHandler,true);
    const c=settingsHelpPop.querySelector('#settingsHelpClose');if(c)c.focus({preventScroll:true});
  }

  function closeHelpPop(){
    if(settingsHelpPop)settingsHelpPop.hidden=true;
    if(settingsHelpBtn)settingsHelpBtn.setAttribute('aria-expanded','false');
    if(settingsKpHelpBtn)settingsKpHelpBtn.setAttribute('aria-expanded','false'); const gh=settingsOverlay&&settingsOverlay.querySelector('#settingsGlassHelpBtn'); if(gh)gh.setAttribute('aria-expanded','false');
    helpKind=null;
    if(settingsHelpKeyHandler){document.removeEventListener('keydown',settingsHelpKeyHandler,true);settingsHelpKeyHandler=null;}
  }

  function syncGlassToggle(){syncSettingsToggle()}
  /* Layout dropdown: Retro Layout = Retro / OldRetro, Modern Layout = Modern / Modern Glass / Aero / Breeze */
  function selectLayout(val){
    const apply=window.miniwinApplyStyle;
    if(typeof apply!=='function')return;
    const isOld=body.classList.contains('oldretro-mode');
    if(val==='oldretro'){
      if(isOld)return;
      if(body.classList.contains('modern-mode'))apply('retro');
      enterOldRetro();
    }else if(val==='retro'){
      if(isOld)exitOldRetro();
      else persistOldRetroDefault(false);
      apply('retro');
    }else if(val==='luna'){
      if(isOld)exitOldRetro();
      else persistOldRetroDefault(false);
      apply('luna');
    }else if(val==='royale'){
      if(isOld)exitOldRetro();
      else persistOldRetroDefault(false);
      apply('royale');
    }else if(val==='zune'){
      if(isOld)exitOldRetro();
      else persistOldRetroDefault(false);
      apply('zune');
    }else if(val==='aqua'){
      if(isOld)exitOldRetro();
      else persistOldRetroDefault(false);
      apply('aqua');
    }else if(val==='brushed'){
      if(isOld)exitOldRetro();
      else persistOldRetroDefault(false);
      apply('brushed');
    }else if(val.indexOf('platinum-')===0){
      if(isOld)exitOldRetro();
      else persistOldRetroDefault(false);
      apply(val);
    }else{
      if(isOld)exitOldRetro(true);        /* leaving OldRetro for a Modern layout keeps OldRetro saved */
      apply(val);
    }
    syncSettingsToggle();
  }
  window.addEventListener('miniwin-style-change',()=>{syncSettingsToggle();syncGlassToggle();});

  function renderSettingsText(){
    if(!settingsBuilt)return;
    const t=settingsT();
    settingsTitleEl.textContent=t.title;
    settingsModeLabelEl.textContent=t.layout||t.displayMode;
    settingsKpHelpBody.textContent=t.kpHelp;
    if(settingsKpHelpBtn){settingsKpHelpBtn.setAttribute('aria-label',t.kpDefault);settingsKpHelpBtn.title=t.kpDefault;}
    renderHelpPop();
    if(settingsHelpBtn){settingsHelpBtn.setAttribute('aria-label',t.diffBtn);settingsHelpBtn.title=t.diffBtn;}
    settingsKpLabelEl.textContent=t.kpDefault;
    settingsKpToggle.setAttribute('aria-label',t.kpDefault);
    syncMotionUI();
    const kpStateEl2=settingsOverlay.querySelector('#settingsKpState');
    if(kpStateEl2)kpStateEl2.textContent=t[settingsKpToggle.getAttribute('aria-pressed')==='true'?'on':'off'];
    settingsDiffPanel.innerHTML='';
    t.rows.forEach(row=>{
      const dt=document.createElement('dt');dt.textContent=row[0];
      const dd=document.createElement('dd');dd.textContent=row[1];
      settingsDiffPanel.appendChild(dt);
      settingsDiffPanel.appendChild(dd);
    });
    settingsOverlay.querySelectorAll('.settings-close,#settingsClose').forEach(b=>b.setAttribute('aria-label',t.close));
    const cur=window.miniwinLanguage==='ko-kp'?'ko':(window.miniwinLanguage||'en');
    const ls=settingsOverlay.querySelector('#settingsLangSelect');if(ls)ls.value=cur;
    const dl=(window.I18N&&(window.I18N[window.miniwinLanguage]||window.I18N.en))||{};
    const ll=settingsOverlay.querySelector('#settingsLangLabel');if(ll)ll.textContent=(dl.language||'Language').replace(/\s*[▾▼v]\s*$/,'');
  }

  /* ---------------- BIOS-style OldRetro settings screen ----------------
     An AMI-Aptio-style Setup Utility: a "Display Mode" item that pops a
     Legacy/UEFI-style two-option selector, with a help pane and key
     legend, standing in for the plain toggle while in OldRetro. */
  function renderBiosKeys(){
    if(!biosKeysEl)return;
    biosKeysEl.innerHTML='';
    const kt=settingsT();
    (touchLike()?kt.biosKeysTouch:kt.biosKeysDesktop).forEach(line=>{
      const d=document.createElement('div');d.textContent=line;biosKeysEl.appendChild(d);
    });
  }

  function updateBiosHelp(which){
    if(!biosHelpEl)return;
    const t=settingsT();
    if(which==='retro')biosHelpEl.textContent=t.biosHelpRetro;
    else if(which==='oldretro')biosHelpEl.textContent=t.biosHelpOldRetro;
    else if(which==='glass')biosHelpEl.textContent=t.biosHelpGlass;
    else if(which==='aero')biosHelpEl.textContent=t.biosHelpAero;
    else if(which==='breeze')biosHelpEl.textContent=t.biosHelpBreeze;
    else if(which==='luna')biosHelpEl.textContent=t.biosHelpLuna;
    else if(which==='royale')biosHelpEl.textContent=t.biosHelpRoyale;
    else if(which==='zune')biosHelpEl.textContent=t.biosHelpZune;
    else if(which==='flat')biosHelpEl.textContent=t.biosHelpFlat;
    else if(which==='flatmetro')biosHelpEl.textContent=t.biosHelpFlatMetro;
    else if(which==='fluent')biosHelpEl.textContent=t.biosHelpFluent;
    else if(which==='adwaita')biosHelpEl.textContent=t.biosHelpAdwaita;
    else if(which==='aqua')biosHelpEl.textContent=t.biosHelpAqua;
    else if(which==='brushed')biosHelpEl.textContent=t.biosHelpBrushed;
    else if(which==='mica')biosHelpEl.textContent=t.biosHelpMica;
    else if(which==='oxygen')biosHelpEl.textContent=t.biosHelpOxygen;
    else if(which==='liquid')biosHelpEl.textContent=t.biosHelpLiquid;
    else if(which==='sequoia')biosHelpEl.textContent=t.biosHelpSequoia;
    else if(which==='modern')biosHelpEl.textContent=t.biosHelpModern;
    else if(which==='kp')biosHelpEl.textContent=t.kpHelp;
    else if(which==='motion')biosHelpEl.textContent=t.biosHelpMotion;
    else if(which==='exitsave')biosHelpEl.textContent=t.biosHelpExitSave;
    else if(which==='exitcancel')biosHelpEl.textContent=t.biosHelpExitCancel;
    else biosHelpEl.textContent=t.biosHelpDefault+'\n\n'+(touchLike()?t.biosHowTouch:t.biosHowDesktop);
  }

  function renderBiosText(){
    if(!settingsBuilt)return;
    const t=settingsT();
    const isOldRetroNow=body.classList.contains('oldretro-mode');
    settingsOverlay.querySelector('#biosTitlebarText').textContent='SegFault777 Setup Utility - Copylight (C) 2026 SegFault777 Systems Inc.';
    biosItemEl.innerHTML='';
    biosItemEl.appendChild(document.createTextNode(t.biosLabel+'\u00a0\u00a0\u00a0\u00a0'));
    const valueB=document.createElement('b');
    valueB.textContent='['+(isOldRetroNow?t.oldretro:t.retro)+']';
    biosItemEl.appendChild(valueB);
    biosOptRetroEl.textContent=t.retro;
    biosOptOldRetroEl.textContent=t.oldretro;
    biosOptGlassEl.textContent=t.glass;
    biosOptAeroEl.textContent='Aero';
    biosOptBreezeEl.textContent='Breeze';
    biosOptLunaEl.textContent='Luna';
    biosOptRoyaleEl.textContent='Royale';
    biosOptZuneEl.textContent='Zune';
    biosOptFlatEl.textContent='Flat';
    biosOptFlatMetroEl.textContent='Flat Metro';
    biosOptFluentEl.textContent='Fluent';
    biosOptAdwaitaEl.textContent='Adwaita';
    biosOptAquaEl.textContent='Old Aqua';
    biosOptBrushedEl.textContent='Brushed Metal';
    biosOptMicaEl.textContent='Mica';
    biosOptOxygenEl.textContent='Oxygen';
    biosOptSequoiaEl.textContent='Sequoia';
    biosOptLiquidEl.textContent='Liquid Glass';
    biosOptModernEl.textContent='Modern';
    biosOptModernAquaEl.textContent='Mid Aqua';
    biosOptModernAquaYosemiteEl.textContent='Modern Aqua';
    biosOptMaterialEl.textContent='Material';
    let kpOn=false;try{kpOn=localStorage.getItem('miniwin-kp-default')==='1'}catch(e){}
    biosKpItemEl.innerHTML='';
    biosKpItemEl.appendChild(document.createTextNode(t.kpDefault+'\u00a0\u00a0\u00a0\u00a0'));
    const kpB=document.createElement('b');kpB.textContent=kpOn?'[Enabled]':'[Disabled]';biosKpItemEl.appendChild(kpB);
    renderBiosLangItem();
    if(biosMotionItemEl){biosMotionItemEl.innerHTML='';biosMotionItemEl.appendChild(document.createTextNode(t.motion+'\u00a0\u00a0\u00a0\u00a0'));const mB=document.createElement('b');mB.textContent=reduceMotionNow()?'[Enabled]':'[Disabled]';biosMotionItemEl.appendChild(mB);}
    settingsOverlay.querySelector('#biosPopupTitle').textContent=t.biosLabel;
    settingsOverlay.querySelector('#biosFooterVersion').textContent='Version 1.0.';
    settingsOverlay.querySelector('#biosFooterTag').textContent='MW01';
    renderBiosKeys();
    updateBiosHelp(null);
    settingsOverlay.querySelectorAll('.settings-close,#settingsClose').forEach(b=>b.setAttribute('aria-label',t.close));
  }

  function renderSettingsAll(){
    renderSettingsText();
    renderBiosText();
    syncGlassToggle();
    if(settingsPanelEl){
      settingsPanelEl.setAttribute('aria-labelledby',body.classList.contains('oldretro-mode')?'biosTitlebarText':'settingsTitle');
    }
  }

  /* focus() is called with preventScroll so the page does not jump; the popup list scrolls on its own,
     so the highlighted entry is brought into its visible area here. */
  function keepBiosOptInView(el){
    const pop=biosPopupEl;if(!pop||!el)return;
    const top=el.offsetTop,bottom=top+el.offsetHeight;
    if(top<pop.scrollTop)pop.scrollTop=top;
    else if(bottom>pop.scrollTop+pop.clientHeight)pop.scrollTop=bottom-pop.clientHeight;
  }
  function biosOptEl(v){const g=settingsOverlay&&settingsOverlay.querySelector('.bios-popup-opt[data-val="'+v+'"]');if(g)return g;return v==='modern-aqua-yosemite'?biosOptModernAquaYosemiteEl:v==='liquid'?biosOptLiquidEl:v==='sequoia'?biosOptSequoiaEl:v==='aqua'?biosOptAquaEl:v==='brushed'?biosOptBrushedEl:v==='mica'?biosOptMicaEl:v==='oxygen'?biosOptOxygenEl:v==='luna'?biosOptLunaEl:v==='flat'?biosOptFlatEl:v==='flatmetro'?biosOptFlatMetroEl:v==='fluent'?biosOptFluentEl:v==='adwaita'?biosOptAdwaitaEl:v==='retro'?biosOptRetroEl:v==='glass'?biosOptGlassEl:v==='aero'?biosOptAeroEl:v==='breeze'?biosOptBreezeEl:v==='modern'?biosOptModernEl:v==='modern-aqua'?biosOptModernAquaEl:v==='material'?biosOptMaterialEl:biosOptOldRetroEl}

  function setBiosHighlight(val){
    biosHighlight=val;
    if(settingsOverlay)settingsOverlay.querySelectorAll('.bios-popup-opt[data-val]').forEach(b=>b.classList.toggle('highlight',b.dataset.val===val));
    biosOptRetroEl.classList.toggle('highlight',val==='retro');
    biosOptOldRetroEl.classList.toggle('highlight',val==='oldretro');
    biosOptGlassEl.classList.toggle('highlight',val==='glass');
    biosOptAeroEl.classList.toggle('highlight',val==='aero');
    biosOptBreezeEl.classList.toggle('highlight',val==='breeze');
    biosOptModernEl.classList.toggle('highlight',val==='modern');
    biosOptModernAquaEl.classList.toggle('highlight',val==='modern-aqua');
    biosOptModernAquaYosemiteEl.classList.toggle('highlight',val==='modern-aqua-yosemite');
    biosOptMaterialEl.classList.toggle('highlight',val==='material');
    biosOptLunaEl.classList.toggle('highlight',val==='luna');
    biosOptRoyaleEl.classList.toggle('highlight',val==='royale');
    biosOptZuneEl.classList.toggle('highlight',val==='zune');
    biosOptFlatEl.classList.toggle('highlight',val==='flat');
    biosOptFlatMetroEl.classList.toggle('highlight',val==='flatmetro');
    biosOptFluentEl.classList.toggle('highlight',val==='fluent');
    biosOptAdwaitaEl.classList.toggle('highlight',val==='adwaita');
    biosOptAquaEl.classList.toggle('highlight',val==='aqua');
    biosOptBrushedEl.classList.toggle('highlight',val==='brushed');
    biosOptMicaEl.classList.toggle('highlight',val==='mica');
    biosOptOxygenEl.classList.toggle('highlight',val==='oxygen');
    biosOptSequoiaEl.classList.toggle('highlight',val==='sequoia');
    biosOptLiquidEl.classList.toggle('highlight',val==='liquid');
    updateBiosHelp(val);
  }

  function openBiosPopup(){
    biosHighlight=body.classList.contains('oldretro-mode')?'oldretro':'retro';
    setBiosHighlight(biosHighlight);
    biosPopupEl.hidden=false;
    biosPopupKeyHandler=(e)=>{
      if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        e.preventDefault();
        const order=['retro','oldretro','modern','modern-aqua','modern-aqua-yosemite','material','glass','aero','breeze','luna','royale','zune','flat','flatmetro','fluent','adwaita','aqua','mica','oxygen','sequoia','liquid','platinum-lavender','platinum-lime','platinum-magenta','system6','nextstep','os2','beos','plastik'];
        let i=order.indexOf(biosHighlight)+(e.key==='ArrowDown'?1:-1);
        i=(i+order.length)%order.length;
        setBiosHighlight(order[i]);
        const oEl=biosOptEl(order[i]);oEl.focus({preventScroll:true});keepBiosOptInView(oEl);
      }else if(e.key==='Enter'){
        e.preventDefault();
        applyBiosSelection(biosHighlight);
      }else if(e.key==='Escape'){
        e.preventDefault();e.stopPropagation();
        closeBiosPopup();
        if(biosItemEl)biosItemEl.focus({preventScroll:true});
      }
    };
    document.addEventListener('keydown',biosPopupKeyHandler,true);
    biosOptEl(biosHighlight).focus({preventScroll:true});
  }

  function closeBiosPopup(){
    if(biosPopupEl)biosPopupEl.hidden=true;
    if(biosPopupKeyHandler){document.removeEventListener('keydown',biosPopupKeyHandler,true);biosPopupKeyHandler=null;}
  }

  /* OldRetro's BIOS screen was missing the Platinum, System 6, NeXTSTEP, OS/2, BeOS and Plastik layouts, and the
     Language setting. These are added to the same popup and menu at set-up time. */
  const BIOS_EXTRA_LAYOUTS=[['platinum-lavender','Platinum Lavender'],['platinum-lime','Platinum Lime'],['platinum-magenta','Platinum Magenta'],['system6','System 6'],['nextstep','NeXTSTEP'],['os2','OS/2'],['beos','BeOS'],['plastik','Plastik']];
  let biosLangItemEl=null,biosLangPopupEl=null,biosLangKeyHandler=null;
  function renderBiosLangItem(){
    if(!biosLangItemEl)return;
    const t=settingsT();
    const cur=(window.miniwinLanguages||[]).find(l=>l[0]===window.miniwinLanguage);
    biosLangItemEl.innerHTML='';
    biosLangItemEl.appendChild(document.createTextNode((t.language||'Language')+'\u00a0\u00a0\u00a0\u00a0'));
    const b=document.createElement('b');b.textContent='['+(cur?cur[1]:(window.miniwinLanguage||'en'))+']';biosLangItemEl.appendChild(b);
  }
  function closeBiosLangPopup(){
    if(biosLangPopupEl)biosLangPopupEl.hidden=true;
    if(biosLangKeyHandler){document.removeEventListener('keydown',biosLangKeyHandler,true);biosLangKeyHandler=null;}
  }
  function openBiosLangPopup(){
    closeBiosPopup();
    if(!biosLangPopupEl)return;
    const t=settingsT();
    biosLangPopupEl.querySelector('#biosLangTitle').textContent=t.language||'Language';
    const list=biosLangPopupEl.querySelector('#biosLangList');
    list.innerHTML='';
    (window.miniwinLanguages||[]).forEach(l=>{
      const code=l[0], name=l[1];
      const b=document.createElement('button');b.type='button';b.className='bios-popup-opt';b.dataset.val=code;b.textContent=name;
      if(code===window.miniwinLanguage)b.classList.add('highlight');
      b.addEventListener('click',()=>{
        if(typeof window.setLanguage==='function')window.setLanguage(code);
        closeBiosLangPopup();
        renderBiosText();
        if(biosLangItemEl)biosLangItemEl.focus({preventScroll:true});
      });
      list.appendChild(b);
    });
    biosLangPopupEl.hidden=false;
    biosLangKeyHandler=(e)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeBiosLangPopup();if(biosLangItemEl)biosLangItemEl.focus({preventScroll:true});}};
    document.addEventListener('keydown',biosLangKeyHandler,true);
  }
  function setupBiosExtras(){
    /* the layouts: one button per missing layout, after the last existing option */
    let ref=biosOptLiquidEl;
    BIOS_EXTRA_LAYOUTS.forEach(([v,label])=>{
      const b=document.createElement('button');
      b.type='button';b.className='bios-popup-opt';b.dataset.val=v;
      b.id='biosOpt'+v.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join('');
      b.textContent=label;
      b.addEventListener('click',()=>applyBiosSelection(v));
      b.addEventListener('mouseenter',()=>setBiosHighlight(v));
      b.addEventListener('focus',()=>setBiosHighlight(v));
      ref.insertAdjacentElement('afterend',b);ref=b;
    });
    /* the language item, after the Layout item */
    const li=document.createElement('button');
    li.type='button';li.className='bios-item';li.id='biosLangItem';
    biosItemEl.insertAdjacentElement('afterend',li);
    biosLangItemEl=li;
    li.addEventListener('click',openBiosLangPopup);
    li.addEventListener('focus',()=>{if(typeof updateBiosHelp==='function')updateBiosHelp('lang')});
    /* the language popup: a sibling of the layout popup, with a scrolling list of every language */
    const pop=document.createElement('div');
    pop.className='bios-popup';pop.id='biosLangPopup';pop.hidden=true;
    pop.innerHTML='<div class="bios-popup-title" id="biosLangTitle"></div><div class="bios-lang-list" id="biosLangList"></div>';
    const list=pop.querySelector('#biosLangList');list.style.maxHeight='60vh';list.style.overflow='auto';
    biosPopupEl.parentNode.appendChild(pop);
    biosLangPopupEl=pop;
    renderBiosLangItem();
  }

  function applyBiosSelection(val){
    closeBiosPopup();
    const isOldRetroNow=body.classList.contains('oldretro-mode');
    if(val==='retro'&&(isOldRetroNow||body.classList.contains('modern-mode')||body.classList.contains('luna-mode')||body.classList.contains('royale-mode')||body.classList.contains('zune-mode')||body.classList.contains('aqua-mode')||body.classList.contains('brushed-mode'))){
      if(isOldRetroNow)exitOldRetro();
      if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle('retro');
      closeSettings();
    }else if(val==='aqua'){
      if(isOldRetroNow)exitOldRetro();else persistOldRetroDefault(false);
      if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle('aqua');
      syncGlassToggle();closeSettings();
    }else if(val==='brushed'){
      if(isOldRetroNow)exitOldRetro();else persistOldRetroDefault(false);
      if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle('brushed');
      syncGlassToggle();closeSettings();
    }else if(val==='luna'){
      if(isOldRetroNow)exitOldRetro();else persistOldRetroDefault(false);
      if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle('luna');
      syncGlassToggle();closeSettings();
    }else if(val==='royale'){
      if(isOldRetroNow)exitOldRetro();else persistOldRetroDefault(false);
      if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle('royale');
      syncGlassToggle();closeSettings();
    }else if(val==='zune'){
      if(isOldRetroNow)exitOldRetro();else persistOldRetroDefault(false);
      if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle('zune');
      syncGlassToggle();closeSettings();
    }else if(val==='modern-aqua'||val==='modern-aqua-yosemite'||val==='material'){
      /* leaving OldRetro for Modern Aqua keeps OldRetro as the saved retro flavour */
      if(isOldRetroNow)exitOldRetro(true);
      if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle(val);
      syncGlassToggle();
      closeSettings();
    }else if(val==='modern'||val==='glass'||val==='aero'||val==='breeze'||val==='flat'||val==='flatmetro'||val==='fluent'||val==='adwaita'||val==='mica'||val==='oxygen'||val==='sequoia'||val==='liquid'){
      /* leaving OldRetro for Modern Glass / Aero keeps OldRetro as the saved retro flavour */
      if(isOldRetroNow)exitOldRetro(true);
      if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle({modern:'modern',glass:'modern-glass',aero:'aero',breeze:'breeze',flat:'flat',flatmetro:'flatmetro',fluent:'fluent',adwaita:'adwaita',mica:'mica',oxygen:'oxygen',sequoia:'sequoia',liquid:'liquid'}[val]);
      syncGlassToggle();
      closeSettings();
    }else if(val==='oldretro'&&!isOldRetroNow){
      if(body.classList.contains('modern-mode')&&typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle('retro');
      enterOldRetro();
      closeSettings();
    }else if(BIOS_EXTRA_LAYOUTS.some(x=>x[0]===val)){
      if(isOldRetroNow)exitOldRetro();
      if(typeof window.miniwinApplyStyle==='function')window.miniwinApplyStyle(val);
      closeSettings();
    }else{
      renderBiosText();
      if(biosItemEl)biosItemEl.focus({preventScroll:true});
    }
  }

  function setExitHighlight(val){
    biosExitHighlight=val;
    biosExitSaveEl.classList.toggle('highlight',val==='save');
    biosExitCancelEl.classList.toggle('highlight',val==='cancel');
    updateBiosHelp(val==='save'?'exitsave':'exitcancel');
  }

  function openExitPrompt(){
    if(!biosExitEl||!biosExitEl.hidden)return;
    closeBiosPopup();
    const tabs=settingsOverlay.querySelectorAll('.bios-tab');
    biosPrevTab=settingsOverlay.querySelector('.bios-tab.active');
    tabs.forEach(t=>t.classList.remove('active'));
    if(tabs[3])tabs[3].classList.add('active'); /* "Save & Exit" tab lights up */
    biosExitEl.hidden=false;
    setExitHighlight('save');
    biosExitKeyHandler=(e)=>{
      if(e.key==='ArrowUp'||e.key==='ArrowDown'){
        e.preventDefault();
        setExitHighlight(biosExitHighlight==='save'?'cancel':'save');
        (biosExitHighlight==='save'?biosExitSaveEl:biosExitCancelEl).focus({preventScroll:true});
      }else if(e.key==='Enter'){
        e.preventDefault();
        if(biosExitHighlight==='save')closeSettings();else closeExitPrompt();
      }else if(e.key==='Escape'){
        e.preventDefault();e.stopPropagation();
        closeExitPrompt();
      }else if(e.key==='Tab'){
        e.preventDefault();
      }
    };
    document.addEventListener('keydown',biosExitKeyHandler,true);
    biosExitSaveEl.focus({preventScroll:true});
  }

  function closeExitPrompt(){
    if(biosExitEl&&!biosExitEl.hidden){
      biosExitEl.hidden=true;
      const tabs=settingsOverlay.querySelectorAll('.bios-tab');
      tabs.forEach(t=>t.classList.remove('active'));
      const back=biosPrevTab||tabs[2]||tabs[0];
      if(back)back.classList.add('active');
      updateBiosHelp(null);
      if(biosItemEl)biosItemEl.focus({preventScroll:true});
    }
    if(biosExitKeyHandler){document.removeEventListener('keydown',biosExitKeyHandler,true);biosExitKeyHandler=null;}
  }

  function buildSettings(){
    if(settingsBuilt)return;
    settingsOverlay=document.createElement('div');
    settingsOverlay.id='settingsOverlay';
    settingsOverlay.hidden=true;
    settingsOverlay.innerHTML=
      '<div class="settings-backdrop" id="settingsBackdrop"></div>'+
      '<div class="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settingsTitle">'+

        '<div class="settings-standard" id="settingsStandard">'+
          '<div class="settings-head"><span id="settingsTitle"></span>'+
            '<span class="wc">'+
              '<span class="wc-b wc-min" aria-hidden="true"><svg class="g-std" viewBox="0 0 10 10"><path d="M2 6.5h6"/></svg><svg class="g-breeze" viewBox="0 0 10 10"><path d="M2.5 3.8L5 6.3l2.5-2.5"/></svg></span>'+
              '<span class="wc-b wc-max" aria-hidden="true"><svg class="g-std" viewBox="0 0 10 10"><rect x="2.5" y="2.5" width="5" height="5"/></svg><svg class="g-breeze" viewBox="0 0 10 10"><path d="M2.5 6.2L5 3.7l2.5 2.5"/></svg></span>'+
              '<button type="button" class="wc-b wc-close" id="settingsClose"><svg class="g-std" viewBox="0 0 10 10"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5"/></svg><svg class="g-breeze" viewBox="0 0 10 10"><path d="M2.8 2.8l4.4 4.4M7.2 2.8L2.8 7.2"/></svg></button>'+
            '</span></div>'+
          '<div class="settings-body">'+
            '<div class="settings-row" id="settingsLayoutRow"><span class="settings-label-wrap"><label class="settings-row-label" id="settingsModeLabel" for="settingsLayoutSelect"></label>'+
              '<button type="button" class="settings-help-btn" id="themeGuideBtn" aria-label="Layout guide" title="Layout guide">?</button>'+
              '</span>'+
              '<select class="settings-lang-select" id="settingsLayoutSelect"></select>'+
            '</div>'+
            '<div class="settings-row" id="settingsLangRow"><label class="settings-row-label" id="settingsLangLabel" for="settingsLangSelect">Language</label>'+
              '<select class="settings-lang-select" id="settingsLangSelect"></select>'+
            '</div>'+
            '<div class="settings-row" id="settingsKpRow"><span class="settings-label-wrap"><span class="settings-row-label" id="settingsKpLabel"></span>'+
              '</span>'+
              '<div class="settings-kp-control"><div class="style-switch" id="settingsKpSwitch" role="group">'+
                '<button class="style-toggle" id="settingsKpToggle" type="button" aria-pressed="false"><span></span></button>'+
              '</div><span class="settings-kp-state" id="settingsKpState" aria-hidden="true"></span></div>'+
            '</div>'+
            '<div class="settings-row" id="settingsMotionRow"><span class="settings-label-wrap"><span class="settings-row-label" id="settingsMotionLabel"></span></span>'+
              '<div class="settings-kp-control"><div class="style-switch" id="settingsMotionSwitch" role="group">'+
                '<button class="style-toggle" id="settingsMotionToggle" type="button" aria-pressed="false"><span></span></button>'+
              '</div><span class="settings-kp-state" id="settingsMotionState" aria-hidden="true"></span></div>'+
            '</div>'+
          '</div>'+
        '</div>'+

        '<div class="settings-bios" id="settingsBios" hidden>'+
          '<div class="bios-titlebar"><span id="biosTitlebarText"></span>'+
            '<button type="button" class="settings-close bios-close" id="biosClose">\u2715</button></div>'+
          '<div class="bios-tabs">'+
            '<span class="bios-tab">Main</span><span class="bios-tab">Advanced</span>'+
            '<span class="bios-tab active">Boot</span><span class="bios-tab">Save &amp; Exit</span>'+
          '</div>'+
          '<div class="bios-main">'+
            '<div class="bios-menu"><button type="button" class="bios-item" id="biosModeItem"></button><button type="button" class="bios-item" id="biosKpItem"></button><button type="button" class="bios-item" id="biosMotionItem"></button></div>'+
            '<div class="bios-side"><div class="bios-help" id="biosHelp"></div><div class="bios-keys" id="biosKeys"></div></div>'+
          '</div>'+
          '<div class="bios-popup" id="biosPopup" hidden>'+
            '<div class="bios-popup-title" id="biosPopupTitle"></div>'+
            '<button type="button" class="bios-popup-opt" id="biosOptRetro" data-val="retro"></button>'+
            '<button type="button" class="bios-popup-opt" id="biosOptOldRetro" data-val="oldretro"></button>'+
            '<button type="button" class="bios-popup-opt" id="biosOptModern" data-val="modern"></button>'+
            '<button type="button" class="bios-popup-opt" id="biosOptModernAqua" data-val="modern-aqua"></button>'+
            '<button type="button" class="bios-popup-opt" id="biosOptModernAquaYosemite" data-val="modern-aqua-yosemite"></button>'+
            '<button type="button" class="bios-popup-opt" id="biosOptMaterial" data-val="material"></button>'+
            '<button type="button" class="bios-popup-opt" id="biosOptGlass" data-val="glass"></button>'+
            '<button type="button" class="bios-popup-opt" id="biosOptAero" data-val="aero"></button>'+
            '<button type="button" class="bios-popup-opt" id="biosOptBreeze" data-val="breeze"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptLuna" data-val="luna"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptRoyale" data-val="royale"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptZune" data-val="zune"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptFlat" data-val="flat"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptFlatMetro" data-val="flatmetro"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptFluent" data-val="fluent"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptAdwaita" data-val="adwaita"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptAqua" data-val="aqua"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptBrushed" data-val="brushed"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptMica" data-val="mica"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptOxygen" data-val="oxygen"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptSequoia" data-val="sequoia"></button>'+
          '<button type="button" class="bios-popup-opt" id="biosOptLiquid" data-val="liquid"></button>'+
          '</div>'+
          '<div class="bios-popup bios-exit" id="biosExit" hidden role="dialog" aria-label="Save &amp; Exit">'+
            '<div class="bios-popup-title">Save &amp; Exit</div>'+
            '<button type="button" class="bios-popup-opt" id="biosExitSave">Save &amp; Exit</button>'+
            '<button type="button" class="bios-popup-opt" id="biosExitCancel">Cancel</button>'+
          '</div>'+
          '<div class="bios-footer"><span id="biosFooterVersion"></span><span id="biosFooterTag"></span></div>'+
        '</div>'+

      '</div>'+

      '<div class="settings-help-pop" id="settingsHelpPop" hidden>'+
        '<div class="settings-help-back" id="settingsHelpBack"></div>'+
        '<div class="settings-help-card" role="dialog" aria-modal="true" aria-labelledby="settingsHelpTitle">'+
          '<div class="settings-help-head"><span id="settingsHelpTitle"></span>'+
            '<button type="button" class="settings-help-close" id="settingsHelpClose"><svg viewBox="0 0 12 12" aria-hidden="true" focusable="false"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></div>'+
          '<dl class="settings-diff-panel" id="settingsDiffPanel"></dl>'+
          '<p class="settings-diff-panel settings-kp-help" id="settingsKpHelpBody" hidden></p>'+
          '<p class="settings-diff-panel settings-kp-help" id="settingsGlassHelpBody" hidden></p>'+
        '</div>'+
      '</div>';
    document.body.appendChild(settingsOverlay);
    settingsPanelEl=settingsOverlay.querySelector('.settings-panel');
    settingsTitleEl=settingsOverlay.querySelector('#settingsTitle');
    settingsModeLabelEl=settingsOverlay.querySelector('#settingsModeLabel');
    settingsLayoutSel=settingsOverlay.querySelector('#settingsLayoutSelect');
    const themeGuideBtn=settingsOverlay.querySelector('#themeGuideBtn');
    if(themeGuideBtn)themeGuideBtn.addEventListener('click',()=>{if(window.miniwinOpenThemeGuide)window.miniwinOpenThemeGuide(themeGuideBtn);});
    settingsLayoutSel.innerHTML=
      '<optgroup label="Retro Layout"><option value="retro">Retro</option><option value="oldretro">OldRetro</option><option value="luna">Luna</option><option value="royale">Royale</option><option value="zune">Zune</option><option value="aqua">Old Aqua</option><option value="brushed">Brushed Metal</option><option value="platinum-lavender">Platinum Lavender</option><option value="platinum-lime">Platinum Lime</option><option value="platinum-magenta">Platinum Magenta</option><option value="system6">System 6</option><option value="nextstep">NeXTSTEP</option><option value="os2">OS/2</option><option value="beos">BeOS</option></optgroup>'+
      '<optgroup label="Modern Layout"><option value="modern">Modern</option><option value="modern-aqua">Mid Aqua</option><option value="modern-aqua-yosemite">Modern Aqua</option><option value="material">Material</option><option value="plastik">Plastik</option><option value="modern-glass">Modern Glass</option><option value="aero">Aero</option><option value="breeze">Breeze</option><option value="flat">Flat</option><option value="flatmetro">Flat Metro</option><option value="fluent">Fluent</option><option value="adwaita">Adwaita</option><option value="mica">Mica</option><option value="oxygen">Oxygen</option><option value="sequoia">Sequoia</option><option value="liquid">Liquid Glass</option></optgroup>';
    const langSel=settingsOverlay.querySelector('#settingsLangSelect');
    langSel.innerHTML=(window.miniwinLanguages||[]).map(l=>'<option value="'+l[0]+'">'+l[1]+'</option>').join('');
    langSel.addEventListener('change',()=>{if(typeof window.setLanguage==='function')window.setLanguage(langSel.value)});
    settingsHelpBtn=settingsOverlay.querySelector('#settingsHelpBtn');
    settingsHelpPop=settingsOverlay.querySelector('#settingsHelpPop');
    settingsHelpTitleEl=settingsOverlay.querySelector('#settingsHelpTitle');
    settingsKpToggle=settingsOverlay.querySelector('#settingsKpToggle');
    settingsKpLabelEl=settingsOverlay.querySelector('#settingsKpLabel');
    settingsDiffPanel=settingsOverlay.querySelector('#settingsDiffPanel');
    settingsKpHelpBtn=settingsOverlay.querySelector('#settingsKpHelpBtn');
    settingsKpHelpBody=settingsOverlay.querySelector('#settingsKpHelpBody');
    settingsMotionToggleEl=settingsOverlay.querySelector('#settingsMotionToggle');
    settingsMotionLabelEl=settingsOverlay.querySelector('#settingsMotionLabel');
    settingsMotionStateEl=settingsOverlay.querySelector('#settingsMotionState');
    biosItemEl=settingsOverlay.querySelector('#biosModeItem');
    biosHelpEl=settingsOverlay.querySelector('#biosHelp');
    biosKeysEl=settingsOverlay.querySelector('#biosKeys');
    biosPopupEl=settingsOverlay.querySelector('#biosPopup');
    biosOptRetroEl=settingsOverlay.querySelector('#biosOptRetro');
    biosOptOldRetroEl=settingsOverlay.querySelector('#biosOptOldRetro');
    biosOptGlassEl=settingsOverlay.querySelector('#biosOptGlass');
    biosOptAeroEl=settingsOverlay.querySelector('#biosOptAero');
    biosOptBreezeEl=settingsOverlay.querySelector('#biosOptBreeze');
    biosOptLunaEl=settingsOverlay.querySelector('#biosOptLuna');
    biosOptRoyaleEl=settingsOverlay.querySelector('#biosOptRoyale');
    biosOptZuneEl=settingsOverlay.querySelector('#biosOptZune');
    biosOptAquaEl=settingsOverlay.querySelector('#biosOptAqua');
    biosOptBrushedEl=settingsOverlay.querySelector('#biosOptBrushed');
    biosOptMicaEl=settingsOverlay.querySelector('#biosOptMica');
    biosOptOxygenEl=settingsOverlay.querySelector('#biosOptOxygen');
    biosOptSequoiaEl=settingsOverlay.querySelector('#biosOptSequoia');
    biosOptLiquidEl=settingsOverlay.querySelector('#biosOptLiquid');
    biosOptFlatEl=settingsOverlay.querySelector('#biosOptFlat');
    biosOptFlatMetroEl=settingsOverlay.querySelector('#biosOptFlatMetro');
    biosOptFluentEl=settingsOverlay.querySelector('#biosOptFluent');
    biosOptAdwaitaEl=settingsOverlay.querySelector('#biosOptAdwaita');
    biosOptModernEl=settingsOverlay.querySelector('#biosOptModern');
    biosOptModernAquaEl=settingsOverlay.querySelector('#biosOptModernAqua');
    biosOptModernAquaYosemiteEl=settingsOverlay.querySelector('#biosOptModernAquaYosemite');
    biosOptMaterialEl=settingsOverlay.querySelector('#biosOptMaterial');
    biosKpItemEl=settingsOverlay.querySelector('#biosKpItem');
    biosMotionItemEl=settingsOverlay.querySelector('#biosMotionItem');
    biosExitEl=settingsOverlay.querySelector('#biosExit');
    biosExitSaveEl=settingsOverlay.querySelector('#biosExitSave');
    biosExitCancelEl=settingsOverlay.querySelector('#biosExitCancel');

    settingsOverlay.addEventListener('pointerdown',e=>{lastPointerType=e.pointerType;},true);
    settingsOverlay.querySelector('#settingsBackdrop').addEventListener('click',()=>{
      if(isOldRetroNow()){if(touchLike())openExitPrompt();} /* desktop: clicking outside does nothing */
      else closeSettings();
    });
    settingsOverlay.querySelectorAll('.settings-close,#settingsClose').forEach(b=>b.addEventListener('click',()=>{
      if(isOldRetroNow())openExitPrompt();else closeSettings();
    }));
    /* keyboard users confirm with Enter (handled in openExitPrompt); only touch taps count as clicks here */
    biosExitSaveEl.addEventListener('click',()=>{if(touchLike())closeSettings();});
    biosExitCancelEl.addEventListener('click',()=>{if(touchLike())closeExitPrompt();});
    biosExitSaveEl.addEventListener('mouseenter',()=>setExitHighlight('save'));
    biosExitCancelEl.addEventListener('mouseenter',()=>setExitHighlight('cancel'));
    biosExitSaveEl.addEventListener('focus',()=>setExitHighlight('save'));
    biosExitCancelEl.addEventListener('focus',()=>setExitHighlight('cancel'));
    settingsLayoutSel.addEventListener('change',()=>selectLayout(settingsLayoutSel.value));
    if(settingsHelpBtn)settingsHelpBtn.addEventListener('click',()=>{if(!settingsHelpPop.hidden&&helpKind==='mode')closeHelpPop();else{closeHelpPop();openHelpPop('mode');}});
    if(settingsKpHelpBtn)settingsKpHelpBtn.addEventListener('click',()=>{if(!settingsHelpPop.hidden&&helpKind==='kp')closeHelpPop();else{closeHelpPop();openHelpPop('kp');}});
    settingsOverlay.querySelector('#settingsHelpClose').addEventListener('click',closeHelpPop);
    settingsOverlay.querySelector('#settingsHelpBack').addEventListener('click',closeHelpPop);
    settingsKpToggle.addEventListener('click',()=>{setKpDefault(settingsKpToggle.getAttribute('aria-pressed')!=='true');});
    biosItemEl.addEventListener('click',openBiosPopup);
    setupBiosExtras();
    biosOptRetroEl.addEventListener('click',()=>applyBiosSelection('retro'));
    biosOptOldRetroEl.addEventListener('click',()=>applyBiosSelection('oldretro'));
    biosOptGlassEl.addEventListener('click',()=>applyBiosSelection('glass'));
    biosOptAeroEl.addEventListener('click',()=>applyBiosSelection('aero'));
    biosOptBreezeEl.addEventListener('click',()=>applyBiosSelection('breeze'));
    biosOptLunaEl.addEventListener('click',()=>applyBiosSelection('luna'));
    biosOptRoyaleEl.addEventListener('click',()=>applyBiosSelection('royale'));
    biosOptZuneEl.addEventListener('click',()=>applyBiosSelection('zune'));
    biosOptFlatEl.addEventListener('click',()=>applyBiosSelection('flat'));
    biosOptFlatMetroEl.addEventListener('click',()=>applyBiosSelection('flatmetro'));
    biosOptFluentEl.addEventListener('click',()=>applyBiosSelection('fluent'));
    biosOptAdwaitaEl.addEventListener('click',()=>applyBiosSelection('adwaita'));
    biosOptLunaEl.addEventListener('mouseenter',()=>setBiosHighlight('luna'));
    biosOptRoyaleEl.addEventListener('mouseenter',()=>setBiosHighlight('royale'));
    biosOptZuneEl.addEventListener('mouseenter',()=>setBiosHighlight('zune'));
    biosOptLunaEl.addEventListener('focus',()=>setBiosHighlight('luna'));
    biosOptRoyaleEl.addEventListener('focus',()=>setBiosHighlight('royale'));
    biosOptZuneEl.addEventListener('focus',()=>setBiosHighlight('zune'));
    biosOptFlatEl.addEventListener('mouseenter',()=>setBiosHighlight('flat'));
    biosOptFlatMetroEl.addEventListener('mouseenter',()=>setBiosHighlight('flatmetro'));
    biosOptFluentEl.addEventListener('mouseenter',()=>setBiosHighlight('fluent'));
    biosOptFlatEl.addEventListener('focus',()=>setBiosHighlight('flat'));
    biosOptFlatMetroEl.addEventListener('focus',()=>setBiosHighlight('flatmetro'));
    biosOptFluentEl.addEventListener('focus',()=>setBiosHighlight('fluent'));
    biosOptAdwaitaEl.addEventListener('mouseenter',()=>setBiosHighlight('adwaita'));
    biosOptAdwaitaEl.addEventListener('focus',()=>setBiosHighlight('adwaita'));
    for(const v of ['aqua','brushed','mica','oxygen','sequoia','liquid']){
      const el=biosOptEl(v);
      el.addEventListener('click',()=>applyBiosSelection(v));
      el.addEventListener('mouseenter',()=>setBiosHighlight(v));
      el.addEventListener('focus',()=>setBiosHighlight(v));
    }
    biosOptModernEl.addEventListener('click',()=>applyBiosSelection('modern'));
    biosOptModernEl.addEventListener('mouseenter',()=>setBiosHighlight('modern'));
    biosOptModernEl.addEventListener('focus',()=>setBiosHighlight('modern'));
    biosOptModernAquaEl.addEventListener('click',()=>applyBiosSelection('modern-aqua'));
    biosOptModernAquaEl.addEventListener('mouseenter',()=>setBiosHighlight('modern-aqua'));
    biosOptModernAquaEl.addEventListener('focus',()=>setBiosHighlight('modern-aqua'));
    biosOptModernAquaYosemiteEl.addEventListener('click',()=>applyBiosSelection('modern-aqua-yosemite'));
    biosOptModernAquaYosemiteEl.addEventListener('mouseenter',()=>setBiosHighlight('modern-aqua-yosemite'));
    biosOptModernAquaYosemiteEl.addEventListener('focus',()=>setBiosHighlight('modern-aqua-yosemite'));
    biosOptMaterialEl.addEventListener('click',()=>applyBiosSelection('material'));
    biosOptMaterialEl.addEventListener('mouseenter',()=>setBiosHighlight('material'));
    biosOptMaterialEl.addEventListener('focus',()=>setBiosHighlight('material'));
    biosOptBreezeEl.addEventListener('mouseenter',()=>setBiosHighlight('breeze'));
    biosOptBreezeEl.addEventListener('focus',()=>setBiosHighlight('breeze'));
    biosOptAeroEl.addEventListener('mouseenter',()=>setBiosHighlight('aero'));
    biosOptAeroEl.addEventListener('focus',()=>setBiosHighlight('aero'));
    biosOptGlassEl.addEventListener('mouseenter',()=>setBiosHighlight('glass'));
    biosOptGlassEl.addEventListener('focus',()=>setBiosHighlight('glass'));
    const biosItems=[biosItemEl,biosLangItemEl,biosKpItemEl,biosMotionItemEl];
    const kpToggleBios=()=>{let on=false;try{on=localStorage.getItem('miniwin-kp-default')==='1'}catch(e){}setKpDefault(!on);renderBiosText();updateBiosHelp('kp');};
    biosKpItemEl.addEventListener('click',kpToggleBios);
    biosKpItemEl.addEventListener('focus',()=>updateBiosHelp('kp'));
    biosKpItemEl.addEventListener('mouseenter',()=>updateBiosHelp('kp'));
    const motionToggleBios=()=>{setMotion(!reduceMotionNow());updateBiosHelp('motion');};
    biosMotionItemEl.addEventListener('click',motionToggleBios);
    biosMotionItemEl.addEventListener('focus',()=>updateBiosHelp('motion'));
    biosMotionItemEl.addEventListener('mouseenter',()=>updateBiosHelp('motion'));
    settingsMotionToggleEl.addEventListener('click',()=>setMotion(!reduceMotionNow()));
    biosItemEl.addEventListener('focus',()=>updateBiosHelp(null));
    biosItems.forEach((el,i)=>el.addEventListener('keydown',e=>{
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();biosItems[(i+(e.key==='ArrowDown'?1:biosItems.length-1))%biosItems.length].focus({preventScroll:true});}
    }));
    biosOptRetroEl.addEventListener('mouseenter',()=>setBiosHighlight('retro'));
    biosOptOldRetroEl.addEventListener('mouseenter',()=>setBiosHighlight('oldretro'));
    biosOptRetroEl.addEventListener('focus',()=>setBiosHighlight('retro'));
    biosOptOldRetroEl.addEventListener('focus',()=>setBiosHighlight('oldretro'));

    settingsBuilt=true;
    renderSettingsAll();
    syncSettingsToggle();
  }

  function openSettings(){
    buildSettings();
    renderSettingsAll();
    syncSettingsToggle();
    settingsOverlay.hidden=false;
    settingsEscHandler=(e)=>{if(e.key==='Escape'){if(isOldRetroNow())openExitPrompt();else closeSettings();}};
    document.addEventListener('keydown',settingsEscHandler);
    const focusTarget=body.classList.contains('oldretro-mode')?biosItemEl:settingsOverlay.querySelector('#settingsClose');
    if(focusTarget)focusTarget.focus({preventScroll:true});
  }

  function closeSettings(){
    if(!settingsOverlay)return;
    closeHelpPop();
    closeExitPrompt();
    closeBiosPopup();
    settingsOverlay.hidden=true;
    if(settingsEscHandler){document.removeEventListener('keydown',settingsEscHandler);settingsEscHandler=null;}
  }

  const settingsBtn=document.getElementById('settingsBtn');
  if(settingsBtn)settingsBtn.addEventListener('click',openSettings);
  window.miniwinOpenSettings=openSettings;

  /* the shell asks for this after entering or leaving OldRetro, and boot.js after a language change */
  MW.oldretro.refreshSettings=()=>{syncSettingsToggle();if(settingsBuilt)renderSettingsAll();};
  MW.oldretro.renderSettingsIfBuilt=()=>{if(settingsBuilt)renderSettingsAll();};
})();
