/* Per-page decoration that depends on the look:
   - the three round "traffic lights" inside every .panel-head (Liquid Glass, see css/themes/modern/40-liquid.css);
   - the scroll-reveal of hero/section/panel blocks (Modern look only; other looks show everything at once). */
(() => {
  const MW = (window.MiniWin = window.MiniWin || {});

  MW.createReveal = () => {
    /* Title-bar traffic lights: three real round elements, so each one can be shaded as a sphere.
       They are placed into every .panel-head, and placed again after a language change rewrites the title text. */
    const ensureLights = () => document.querySelectorAll('.panel-head').forEach(head => {
      if (head.querySelector(':scope > .lq-lights')) return;
      const lights = document.createElement('span');
      lights.className = 'lq-lights';
      lights.setAttribute('aria-hidden', 'true');
      lights.innerHTML = '<i></i><i></i><i></i>';
      head.insertBefore(lights, head.firstChild);
    });
    ensureLights();
    window.addEventListener('miniwin-language-change', ensureLights);

    const items = [...document.querySelectorAll('main .hero-grid > *, main section .head, main section .panel')];
    items.forEach((el, i) => {
      el.classList.add('modern-reveal');
      if (i % 5) el.classList.add('delay-' + Math.min(i % 5, 5));
    });

    let observer = null;
    let textReady = !window.miniwinLanguageReady;   /* wait for translated text so the layout is final */
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); observer.unobserve(e.target); }
      }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    }

    return {
      setTextReady() { textReady = true; },
      /* called after every look change */
      update(modern, reduce) {
        items.forEach(el => {
          el.classList.remove('is-visible');
          if (!modern || reduce) el.classList.add('is-visible');
        });
        if (observer) {
          if (modern && !reduce && textReady) items.forEach(el => observer.observe(el));
          else items.forEach(el => observer.unobserve(el));
        }
      }
    };
  };
})();
