/* Modern looks: text enters from below one character at a time (splitting lives in char-split.js). */
(()=>{
  const SELECTORS=[
    '.hero .tag', '.hero h1', '.hero p', '.hero .image-credit',
    'main section .head .eyebrow', 'main section .head h2', 'main section .head p',
    'main section .panel-head', 'main section .fact small',
    'main section .card .badge', 'main section .card h3', 'main section .card p',
    'footer .foot > div'
  ];
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');

  const {split,unwrap}=window.MiniWin.charSplit;

  const prepare=()=>{
    const isModern=document.body.classList.contains('modern-mode');
    document.querySelectorAll(SELECTORS.join(',')).forEach(root=>{
      if(isModern){
        split(root);
      }else{
        unwrap(root);
        root.classList.remove('char-stagger','char-motion-parent');
      }
    });
  };

  /* Existing language switching rewrites textContent. Re-split after every language click. */
  document.querySelectorAll('.lang-menu button[data-lang]').forEach(btn=>{
    btn.addEventListener('click',()=>requestAnimationFrame(prepare));
  });

  window.addEventListener('miniwin-language-change',()=>requestAnimationFrame(prepare));
  prepare();

  /* When switching into Modern after the initial reveal pass, replay the character entrance. */
  const toggle=document.getElementById('styleToggle');
  if(toggle){
    toggle.addEventListener('click',()=>{
      requestAnimationFrame(()=>{
        prepare();
        document.querySelectorAll('.modern-reveal').forEach(el=>{
          if(!document.body.classList.contains('modern-mode')) return;
          if(el.getBoundingClientRect().top < innerHeight*.92){
            el.classList.remove('is-visible');
            void el.offsetWidth;
            requestAnimationFrame(()=>el.classList.add('is-visible'));
          }
        });
      });
    });
  }

  if(reduce.matches||(window.miniwinReduceMotion&&window.miniwinReduceMotion())){
    document.querySelectorAll('.char-stagger').forEach(el=>el.classList.add('char-motion-parent'));
  }
})();
