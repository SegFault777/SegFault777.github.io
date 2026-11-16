/* Layout guide (the "?" next to the Layout setting). A window with a button for every layout. A click shows that layout's
   description in five labelled lines: the motif, the features (in prose), the devices it applies to ("-" if none), the
   pros and the cons. Korean for ko and ko-kp, English for every other language. The window uses the layout's own .panel,
   .panel-head and .btn classes, so it takes the look of the current layout. Texts: theme-help-data.js. */
(() => {
  const { TEXT, L } = window.MiniWin.themeGuideText;
  const ORDER = ["retro", "oldretro", "luna", "royale", "zune", "aqua", "brushed", "system6", "nextstep", "os2", "beos", "platinum-lavender", "platinum-lime", "platinum-magenta", "modern", "modern-aqua", "modern-aqua-yosemite", "material", "plastik", "modern-glass", "aero", "breeze", "flat", "flatmetro", "fluent", "adwaita", "mica", "oxygen", "sequoia", "liquid"];

  let overlay=null, opener=null, current=null;
  const gx=(key,fb)=>{const d=(window.I18N&&window.I18N[window.miniwinLanguage||''])||{};const v=d[key];return (typeof v==='string'&&v)?v:fb};
  const lang=()=>{const v=(window.miniwinLanguage||document.documentElement.lang||'en').toLowerCase();return /^ko/.test(v)?'ko':'en'};
  const T=()=>TEXT[lang()];
  const stopAll=(e)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close()}};
  function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}

  function build(){
    if(overlay)return;
    overlay=el('div','theme-guide-overlay');
    overlay.hidden=true;
    const panel=el('div','panel theme-guide');
    const head=el('div','panel-head');
    const title=el('span',null,'');
    head.appendChild(title);
    const wc=el('span','wc');
    const closeBtn=el('button','wc-b wc-close');
    closeBtn.type='button';
    closeBtn.setAttribute('aria-label','Close');
    closeBtn.innerHTML='<svg viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M2.5 2.5l5 5M7.5 2.5l-5 5"/></svg>';
    closeBtn.addEventListener('click',close);
    wc.appendChild(closeBtn);
    head.appendChild(wc);
    panel.appendChild(head);
    const body=el('div','theme-guide-body');
    const hint=el('p','theme-guide-hint');
    body.appendChild(hint);
    const grid=el('div','theme-guide-grid');
    ORDER.forEach(key=>{
      const b=el('button','btn theme-guide-pick',L[key].n);
      b.type='button';
      b.dataset.key=key;
      b.addEventListener('click',()=>show(key));
      grid.appendChild(b);
    });
    body.appendChild(grid);
    const detail=el('div','card theme-guide-detail');
    detail.hidden=true;
    body.appendChild(detail);
    panel.appendChild(body);
    overlay.appendChild(panel);
    overlay._refs={title,hint,grid,detail,closeBtn};
    overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
    document.body.appendChild(overlay);
    document.addEventListener('keydown',e=>{if(overlay&&!overlay.hidden)stopAll(e)},true);
    retext();
  }

  function retext(){
    if(!overlay)return;
    const t=T(), r=overlay._refs;
    r.title.textContent=gx('gl_title',t.title);
    r.hint.textContent=gx('gl_hint',t.hint);
    r.closeBtn.setAttribute('aria-label',gx('gl_close',t.close));
    r.closeBtn.title=gx('gl_close',t.close);
    if(current)show(current,true);
  }

  function show(key,silent){
    current=key;
    const r=overlay._refs, t=T(), d=L[key], v=d[lang()];
    r.grid.querySelectorAll('.theme-guide-pick').forEach(b=>{const on=b.dataset.key===key;b.classList.toggle('primary',on);b.setAttribute('aria-pressed',on?'true':'false')});
    r.detail.innerHTML='';
    r.detail.appendChild(el('h3',null,d.n));
    const lk=key.replace(/-/g,'_');
    [['motif','m',v.m],['feature','f',v.f],['device','d',v.d],['pro','p',v.p],['con','c',v.c]].forEach(([k,f,fb])=>{
      const p=el('p',null);
      p.appendChild(el('strong',null,gx('gl_'+k,t[k])+': '));
      p.appendChild(document.createTextNode(gx('gl_'+lk+'_'+f,fb)));
      r.detail.appendChild(p);
    });
    r.detail.hidden=false;
    if(!silent){const b=r.grid.querySelector('[data-key="'+key+'"]');if(b)b.focus({preventScroll:true})}
  }

  function open(btn){
    build();
    opener=btn||null;
    retext();
    overlay.hidden=false;
    if(!current){overlay._refs.detail.hidden=true;}
    const first=overlay._refs.grid.querySelector('.theme-guide-pick');
    (overlay._refs.closeBtn||first).focus({preventScroll:true});
  }
  function close(){
    if(!overlay||overlay.hidden)return;
    overlay.hidden=true;
    if(opener&&opener.focus)opener.focus({preventScroll:true});
  }

  window.miniwinOpenThemeGuide=open;
  window.miniwinCloseThemeGuide=close;
  document.addEventListener('miniwin-language-change',()=>retext());
})();
