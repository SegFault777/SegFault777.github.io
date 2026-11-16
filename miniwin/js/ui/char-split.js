/* Character-by-character text entrance (Modern looks): every word of an element is wrapped in .word and every
   character in .char; css/motion/17-modern-stagger.css animates them. Shared by MiniWin (ui/modern-stagger.js)
   and the MiniDAW view of the home page (site/js/views/minidaw-reveal.js). */
(()=>{
  const MW=(window.MiniWin=window.MiniWin||{});

  const unwrap=(root)=>{
    root.querySelectorAll(':scope .char').forEach(span=>span.replaceWith(document.createTextNode(span.textContent||'')));
    root.querySelectorAll(':scope .word').forEach(w=>w.replaceWith(...w.childNodes));
    root.normalize();
  };

  const split=(root)=>{
    if(!root || root.closest('.canary-modal')) return;
    root.classList.add('char-stagger');
    unwrap(root);
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(node){
      if(!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      if(node.parentElement && node.parentElement.closest('.char')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }});
    const nodes=[];
    while(walker.nextNode()) nodes.push(walker.currentNode);
    let index=0;
    nodes.forEach(node=>{
      const frag=document.createDocumentFragment();
      /* Keep each word on one line (the per-character spans would otherwise let lines break mid-word).
         Very long unspaced runs (Chinese / Japanese sentences) stay unwrapped so they can still wrap. */
      node.nodeValue.split(/(\s+)/).forEach(tok=>{
        if(!tok)return;
        if(/^\s+$/.test(tok)){frag.appendChild(document.createTextNode(tok));return;}
        const chars=[...tok];
        const host=chars.length<=20?document.createElement('span'):frag;
        if(host!==frag)host.className='word';
        chars.forEach(ch=>{
          const span=document.createElement('span');
          span.className='char';
          span.style.setProperty('--char-i',String(Math.min(index,48)));
          span.textContent=ch;
          host.appendChild(span);
          index++;
        });
        if(host!==frag)frag.appendChild(host);
      });
      node.replaceWith(frag);
    });
  };

  MW.charSplit={split,unwrap};
})();
