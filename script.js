(function(){
  const deck = document.getElementById('deck');
  const slides = Array.from(deck.querySelectorAll('.slide'));
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const progressBar = document.getElementById('progressBar');

  let index = Math.max(0, Math.min(slides.length - 1, getIndexFromHash()));

  function getIndexFromHash(){
    const h = window.location.hash.replace('#','');
    if(!h) return 0;
    const m = h.match(/^s-(\d+)$/);
    if(!m) return 0;
    const i = parseInt(m[1],10);
    return isNaN(i) ? 0 : i;
  }

  function setHash(){
    const id = `s-${index}`;
    if(window.location.hash !== `#${id}`){
      window.location.hash = id;
    }
  }

  function goTo(i){
    index = Math.max(0, Math.min(slides.length - 1, i));
    const offset = -index * 100;
    deck.style.transform = `translateX(${offset}%)`;
    updateProgress();
    setHash();
    slides[index].focus?.();
  }

  function next(){ goTo(index + 1); }
  function prev(){ goTo(index - 1); }

  function updateProgress(){
    const pct = ((index + 1) / slides.length) * 100;
    progressBar.style.width = `${pct}%`;
  }

  // Layout init
  deck.style.display = 'flex';
  deck.style.transition = 'transform .35s ease';
  slides.forEach(s => { s.setAttribute('tabindex','-1'); });
  goTo(index);

  // Controls
  nextBtn.addEventListener('click', next);
  prevBtn.addEventListener('click', prev);

  document.addEventListener('keydown', (e) => {
    if(['ArrowRight','PageDown','Space',' '].includes(e.key)) { e.preventDefault(); next(); }
    if(['ArrowLeft','PageUp','Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
    if(e.key === 'Home') { e.preventDefault(); goTo(0); }
    if(e.key === 'End') { e.preventDefault(); goTo(slides.length - 1); }
  });

  window.addEventListener('hashchange', () => goTo(getIndexFromHash()));

  // Touch swipe
  let touchStartX = 0; let touchEndX = 0;
  deck.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].screenX; });
  deck.addEventListener('touchend', e => {
    touchEndX = e.changedTouches[0].screenX;
    const dx = touchEndX - touchStartX;
    if (Math.abs(dx) > 40){ dx < 0 ? next() : prev(); }
  });

  // Timer controls (global + per-slide buttons)
  const timeDisplay = document.getElementById('timeDisplay');
  const customSeconds = document.getElementById('customSeconds');
  let remainingMs = 0;
  let timerId = null;
  let lastTick = 0;

  function fmt(ms){
    const s = Math.max(0, Math.ceil(ms/1000));
    const m = Math.floor(s/60).toString().padStart(2,'0');
    const r = (s%60).toString().padStart(2,'0');
    return `${m}:${r}`;
  }

  function beep(){
    try{
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.01);
      o.start();
      setTimeout(()=>{ g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.05); o.stop(ctx.currentTime + 0.08); ctx.close(); }, 180);
    }catch(_e){ /* ignore */ }
  }

  function start(seconds){
    remainingMs = Math.max(0, seconds*1000);
    lastTick = performance.now();
    tick();
  }

  function tick(){
    cancelAnimationFrame(timerId);
    timerId = requestAnimationFrame(loop);
  }

  function loop(now){
    const dt = now - lastTick; lastTick = now; remainingMs -= dt;
    if (remainingMs <= 0){ remainingMs = 0; updateTime(); beep(); cancelAnimationFrame(timerId); return; }
    updateTime(); timerId = requestAnimationFrame(loop);
  }

  function pause(){ cancelAnimationFrame(timerId); timerId = null; }
  function reset(){ pause(); remainingMs = 0; updateTime(); }
  function updateTime(){ if(timeDisplay) timeDisplay.textContent = fmt(remainingMs); }
  updateTime();

  function findTimerSeconds(target){
    const s = target?.getAttribute('data-timer');
    return s ? parseInt(s,10) : NaN;
  }

  document.body.addEventListener('click', (e) => {
    const t = e.target;
    if(!(t instanceof HTMLElement)) return;

    // Start presets from chips or activity buttons
    const secs = findTimerSeconds(t);
    if(!isNaN(secs)) { start(secs); return; }

    // Pause / Reset from chips or activity buttons
    const action = t.getAttribute('data-action');
    if(action === 'pause'){ pause(); return; }
    if(action === 'reset'){ reset(); return; }
    if(action === 'start-custom'){
      const v = parseInt(customSeconds.value, 10);
      if(!isNaN(v) && v > 0){ start(v); }
      return;
    }
  });
})();
