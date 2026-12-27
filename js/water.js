/* خلفية الصفحة: كل لون جديد يملي الشاشة مثل الماي */
window.Water = (function(){
  const cv = document.getElementById('water'), cx = cv.getContext('2d');
  let W = 0, H = 0, base = '#5fb63a', layers = [], dirty = true, time = 0;

  function size(){
    const d = 1;
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    cx.setTransform(d, 0, 0, d, 0, 0);
    dirty = true;
  }
  function edge(l, off, color, alpha){
    const calm = Math.sin(Math.min(Math.max(l.lvl, 0), 1) * Math.PI);
    const amp = (H * .018 + 10) * (.35 + calm), up = l.dir > 0;
    const y0 = up ? H - l.lvl * H - off : l.lvl * H + off;
    cx.globalAlpha = alpha; cx.fillStyle = color; cx.beginPath();
    cx.moveTo(0, up ? H : 0);
    for (let x = 0; x <= W + 16; x += 16)
      cx.lineTo(x, y0 + Math.sin(x * .0052 + time * 3.1 + off) * amp + Math.sin(x * .0131 - time * 4.3 + off * 2) * amp * .42);
    cx.lineTo(W + 16, up ? H : 0); cx.closePath(); cx.fill(); cx.globalAlpha = 1;
  }
  // وضع السكرول: a اللون القديم، b الجديد، f نسبة الانتقال. rise يصعد مثل الماي، burst ينفجر من النص
  let scr = null;
  function scrub(a, b, f, mode){
    if (layers.length) return false;
    if (f <= 0 || f >= 1){ const c = f <= 0 ? a : b; if (scr || base !== c){ scr = null; base = c; dirty = true; } return true; }
    base = a; scr = {color: b, dir: 1, lvl: -.09 + f * 1.18, f, mode}; return true;
  }
  const radius = (f, a) => Math.hypot(W, H) * .6 * f * (1 + .05 * Math.sin(a * 5 + time * 2.4) + .03 * Math.sin(a * 9 - time * 3.1));
  function blob(l, k, color, alpha){
    cx.globalAlpha = alpha; cx.fillStyle = color; cx.beginPath();
    for (let i = 0; i <= 72; i++){ const a = i / 72 * Math.PI * 2, r = radius(l.f, a) * k; cx.lineTo(W / 2 + Math.cos(a) * r, H * .52 + Math.sin(a) * r); }
    cx.fill(); cx.globalAlpha = 1;
  }
  // حد الموجة كمضلّع، حتى الكلمات تنغمر بنفس خط الماي
  function clip(){
    if (!scr || scr.mode !== 'rise') return null;
    const calm = Math.sin(Math.min(Math.max(scr.lvl, 0), 1) * Math.PI), amp = (H * .018 + 10) * (.35 + calm), y0 = H - scr.lvl * H, pts = [];
    for (let x = 0; ; x += 40){ const q = Math.min(x, W); pts.push(q + 'px ' + (y0 + Math.sin(q * .0052 + time * 3.1) * amp + Math.sin(q * .0131 - time * 4.3) * amp * .42).toFixed(1) + 'px'); if (q === W) break; }
    const e = pts.join(','); return {below: `polygon(${e},${W}px ${H}px,0 ${H}px)`, above: `polygon(${e},${W}px 0,0 0)`};
  }
  function draw(dt){
    if (scr){
      time += dt; cx.fillStyle = base; cx.fillRect(0, 0, W, H);
      if (scr.mode === 'burst'){ blob(scr, 1.16, scr.color, .35); blob(scr, 1.07, '#fff', .25); blob(scr, 1, scr.color, 1); }
      else { edge(scr, H * .055, scr.color, .35); edge(scr, H * .026, '#fff', .22); edge(scr, 0, scr.color, 1); }
      return;
    }
    if (!layers.length && !dirty) return;
    time += dt;
    cx.fillStyle = base; cx.fillRect(0, 0, W, H);
    for (const l of layers){ edge(l, H * .055, l.color, .35); edge(l, H * .026, '#fff', .22); edge(l, 0, l.color, 1); }
    dirty = false;
  }
  // مكان خط الماي هسه، حتى تنصبغ القنينة وياه بالضبط
  function edgeNow(){
    const l = layers[layers.length - 1] || (scr && scr.mode === 'rise' ? scr : null); if (!l) return null;
    const calm = Math.sin(Math.min(Math.max(l.lvl, 0), 1) * Math.PI);
    return {up: l.dir > 0 ? l.lvl * H : H - l.lvl * H, dir: l.dir, amp: (H * .018 + 10) * (.35 + calm), t: time};
  }
  function fill(color, dir, instant){
    if (scr){ base = scr.f < .5 ? base : scr.color; scr = null; dirty = true; }
    const top = layers.length ? layers[layers.length - 1].color : base;
    if (color === top) return;
    if (instant){ layers = []; base = color; dirty = true; return; }
    const l = {color, dir, lvl: -.09};
    layers.push(l);
    gsap.to(l, {lvl: 1.09, duration: .95, ease: 'power2.inOut', onComplete(){
      const i = layers.indexOf(l);
      if (i > -1){ base = l.color; layers.splice(0, i + 1); dirty = true; }
    }});
  }
  addEventListener('resize', size); size();
  return {draw, fill, edgeNow, scrub, clip, get busy(){ return layers.length > 0; }, get scrubbing(){ return !!scr; }};
})();
