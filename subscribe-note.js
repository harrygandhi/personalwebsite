/* ═══════════════════════════════════════════════════════════
   SUBSCRIBE + CONFIRMATION NOTE
   Shared by index, writing and blog-post. Sends the email to
   /api/subscribe (netlify/functions/subscribe.js) and answers with a
   small taped postcard instead of a browser alert.

   Usage: <button onclick="subscribe('inputId')">. With no id it uses
   #subEmail. Enter in a subscribe input submits too.
   ═══════════════════════════════════════════════════════════ */
(function(){
  const CSS = `
.sn-note{
  position:fixed;right:40px;bottom:40px;z-index:300;
  width:330px;max-width:calc(100vw - 32px);box-sizing:border-box;
  padding:28px 30px 22px;
  background:#fffdf9;color:#1a1a1a;
  font-family:'Brygada 1918',Georgia,serif;text-align:left;
  box-shadow:0 1px 2px rgba(0,0,0,.05),0 12px 32px rgba(70,50,30,.12);
  transform:rotate(-1.2deg);
  animation:sn-in .55s cubic-bezier(.2,.8,.25,1) both;
}
.sn-note.sn-out{animation:sn-out .35s ease-in both;}
.sn-note::before{
  content:'';position:absolute;top:-8px;left:50%;margin-left:-32px;
  width:64px;height:16px;border-radius:1px;
  background:rgba(200,190,170,.45);transform:rotate(-3deg);
}
.sn-mark{display:block;font-size:13px;color:#c47a3a;margin-bottom:10px;letter-spacing:2px;}
.sn-title{font-size:19px;font-weight:600;line-height:1.3;margin:0 0 8px;letter-spacing:-.2px;}
.sn-body{font-size:14.5px;font-style:italic;line-height:1.7;color:#5a554f;margin:0;}
.sn-close{
  position:absolute;top:6px;right:6px;width:36px;height:36px;
  border:none;background:none;cursor:pointer;
  font:20px/1 Georgia,serif;color:#b0a99e;transition:color .2s;
}
.sn-close:hover,.sn-close:focus-visible{color:#1a1a1a;}
.sn-note.sn-warn .sn-mark{color:#b0a99e;}
input.sn-invalid{border-color:#c47a3a !important;box-shadow:0 0 0 1px #c47a3a inset;}
button.sn-busy{opacity:.6;cursor:progress;}
@keyframes sn-in{
  from{opacity:0;transform:translateY(18px) rotate(1deg);}
  to{opacity:1;transform:translateY(0) rotate(-1.2deg);}
}
@keyframes sn-out{
  to{opacity:0;transform:translateY(10px) rotate(-1.2deg);}
}
@media(max-width:900px){
  .sn-note{left:16px;right:16px;bottom:20px;width:auto;max-width:none;margin:0 auto;transform:rotate(-.6deg);}
  .sn-close{width:44px;height:44px;top:2px;right:2px;}
  @keyframes sn-in{
    from{opacity:0;transform:translateY(18px) rotate(.5deg);}
    to{opacity:1;transform:translateY(0) rotate(-.6deg);}
  }
}
@media(prefers-reduced-motion:reduce){
  .sn-note,.sn-note.sn-out{animation-duration:.01s;}
}`;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const NOTES = {
    success: {
      mark: '✦', title: "You're on the list.",
      body: 'Thank you for reading along. New scribbles will find their way to your inbox.', ms: 7000
    },
    invalid: {
      mark: '✧', title: 'That email looks a little off.',
      body: 'Mind checking it and trying again?', ms: 5000, warn: true
    },
    failed: {
      mark: '✧', title: 'Something went sideways.',
      body: "It didn't go through on our end. Please try again in a moment.", ms: 8000, warn: true
    }
  };

  let current = null, timer = null;

  function hideNote(){
    clearTimeout(timer);
    const el = current;
    current = null;
    if(!el) return;
    el.classList.add('sn-out');
    setTimeout(() => el.remove(), 350);
  }

  // Desktop: sit the note just under the form that was used (or above it if
  // there's no room, e.g. the footer form on an essay). Phones keep the CSS
  // full-width bottom placement.
  function placeNear(el, anchor){
    if(!anchor || innerWidth <= 900) return;
    const r = anchor.getBoundingClientRect();
    const w = el.offsetWidth, h = el.offsetHeight, gap = 22, edge = 24;
    let left = r.left + r.width / 2 - w / 2;
    left = Math.max(edge, Math.min(left, innerWidth - w - edge));
    let top = r.bottom + gap;
    // Above needs a little extra: the tilt pushes the lower corner down
    if(top + h > innerHeight - edge) top = Math.max(edge, r.top - h - gap - 10);
    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.style.right = 'auto';
    el.style.bottom = 'auto';
  }

  function showNote(kind, anchor){
    const n = NOTES[kind];
    if(current){ clearTimeout(timer); current.remove(); current = null; }
    const el = document.createElement('div');
    el.className = 'sn-note' + (n.warn ? ' sn-warn' : '');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML =
      '<button class="sn-close" type="button" aria-label="Close">×</button>' +
      '<span class="sn-mark" aria-hidden="true">' + n.mark + '</span>' +
      '<p class="sn-title">' + n.title + '</p>' +
      '<p class="sn-body">' + n.body + '</p>';
    el.querySelector('.sn-close').addEventListener('click', hideNote);
    // Pause the auto-dismiss while the reader is looking at it
    el.addEventListener('mouseenter', () => clearTimeout(timer));
    el.addEventListener('mouseleave', () => { timer = setTimeout(hideNote, 2500); });
    document.body.appendChild(el);
    placeNear(el, anchor);
    current = el;
    timer = setTimeout(hideNote, n.ms);
  }

  function closeMobileMenu(){
    const nav = document.getElementById('nav');
    if(nav && nav.classList.contains('menu-open') && typeof window.toggleMenu === 'function'){
      window.toggleMenu();
    }
  }

  const VALID = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const busy = new Set();

  window.subscribe = async function(inputId){
    const input = document.getElementById(inputId || 'subEmail');
    if(!input || busy.has(input)) return;
    const button = input.parentElement && input.parentElement.querySelector('button');
    const form = input.parentElement;
    const email = input.value.trim();

    input.classList.remove('sn-invalid');
    if(!VALID.test(email)){
      input.classList.add('sn-invalid');
      input.focus();
      showNote('invalid', form);
      return;
    }

    busy.add(input);
    const label = button ? button.textContent : '';
    if(button){ button.disabled = true; button.classList.add('sn-busy'); button.textContent = 'Subscribing…'; }
    try{
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email})
      });
      if(res.ok){
        input.value = '';
        input.blur();
        closeMobileMenu();
        showNote('success', form);
      } else if(res.status === 400){
        input.classList.add('sn-invalid');
        showNote('invalid', form);
      } else {
        showNote('failed', form);
      }
    }catch(e){
      console.error(e);
      showNote('failed', form);
    }finally{
      busy.delete(input);
      if(button){ button.disabled = false; button.classList.remove('sn-busy'); button.textContent = label; }
    }
  };

  // Enter submits; typing clears the "looks off" outline
  document.addEventListener('keydown', e => {
    const t = e.target;
    if(e.key === 'Enter' && t.matches && t.matches('input[type=email]')){
      const btn = t.parentElement && t.parentElement.querySelector('button[onclick*="subscribe"]');
      if(btn){ e.preventDefault(); btn.click(); }
    }
    if(e.key === 'Escape' && current) hideNote();
  });
  document.addEventListener('input', e => {
    if(e.target.classList && e.target.classList.contains('sn-invalid')) e.target.classList.remove('sn-invalid');
  });
})();
