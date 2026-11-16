/* OldRetro start-up: keep the shell text and the settings text in step with the language, listen for the typed
   words "old" (enter OldRetro) and "retro" (leave it), and restore OldRetro on load when it was the saved default. */
(()=>{
  const MW=(window.MiniWin=window.MiniWin||{});
  const body=document.body;
  const {isBuilt,renderShellContent,renderMenubar,renderSettingsIfBuilt,enterOldRetro,exitOldRetro}=MW.oldretro;

  window.addEventListener('miniwin-language-change',()=>{
    if(body.classList.contains('oldretro-mode')&&isBuilt()){
      renderShellContent();
      renderMenubar();
    }
    renderSettingsIfBuilt();
  });

  /* Keyboard buffer, mirroring the existing NKBK easter egg pattern above. */
  let buffer='';
  document.addEventListener('keydown',(e)=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.key.length!==1){return;}
    const ch=e.key.toLowerCase();
    if(!/[a-z]/.test(ch)){buffer='';return;}
    buffer=(buffer+ch).slice(-6);
    if(buffer.endsWith('old')){
      buffer='';
      enterOldRetro();
    }else if(buffer.endsWith('retro')){
      buffer='';
      exitOldRetro();
    }
  });

  /* If OldRetro was left as the saved default, restore it instantly on load
     (no boot replay) — but only when the saved base style is Retro, since
     OldRetro is a sub-state of Retro, not Modern. */
  try{
    const savedStyle=localStorage.getItem('miniwin-style')||(typeof window.miniwinPlatformStyle==='function'?window.miniwinPlatformStyle():'retro');
    if((savedStyle==='retro'||savedStyle==='luna'||savedStyle==='royale'||savedStyle==='zune'||savedStyle==='aqua'||savedStyle==='brushed') && localStorage.getItem('miniwin-oldretro')==='1'){
      enterOldRetro({skipBoot:true});
    }
  }catch(e){}
})();
