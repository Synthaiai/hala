/* خلفية الصفحة: كل لون جديد يملي الشاشة مثل الماي */
window.Water = (function(){
  const cv = document.getElementById('water');
  // شيدر واحد يرسم الموجة والانفجار، أخف بهواي من رسم أشكال بحجم الشاشة. إذا ماكو WebGL نرجع للرسم العادي
  const gl = cv.getContext('webgl', {alpha: false, antialias: false, depth: false, stencil: false}), cx = gl ? null : cv.getContext('2d'), U = {};
  if (gl){
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 S;uniform vec3 C,G,O;uniform float d,t,dir,lvl,amp,mode;
      vec4 o;void over(vec3 c,float a){o=vec4(c*a,a)+o*(1.-a);}
      float wave(vec2 q,float f){float y=dir>0.?S.y-lvl*S.y-f:lvl*S.y+f;y+=sin(q.x*.0052+t*3.1+f)*amp+sin(q.x*.0131-t*4.3+f*2.)*amp*.42;return clamp((q.y-y)*dir*d+.5,0.,1.);}
      void main(){vec2 q=vec2(gl_FragCoord.x/d,S.y-gl_FragCoord.y/d);o=vec4(0.);
        if(mode<.5){over(C,wave(q,S.y*.055)*.35);over(vec3(1.),wave(q,S.y*.026)*.22);over(C,wave(q,0.));}
        else{vec2 v=q-O.xy;float a=atan(v.y,v.x),r=O.z*(1.+.05*sin(a*5.+t*2.4)+.03*sin(a*9.-t*3.1)),l=length(v);over(G,clamp((r*1.2-l)*d,0.,1.));over(vec3(1.),clamp((r*1.08-l)*d,0.,1.)*.55);over(C,clamp((r-l)*d,0.,1.));}
        gl_FragColor=o;}`));
    gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const n of ['S', 'C', 'G', 'O', 'd', 't', 'dir', 'lvl', 'amp', 'mode']) U[n] = gl.getUniformLocation(pr, n);
    cv.addEventListener('webglcontextlost', () => { cv.style.background = 'var(--bg)'; });
  }
  let D = 1; const rgb = {}, hex = c => rgb[c] || (rgb[c] = [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16) / 255));
  function clear(c){ const k = hex(c); gl.clearColor(k[0], k[1], k[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.S, W, H); gl.uniform1f(U.d, D); gl.uniform1f(U.t, time); }
  function quad(l){
    const calm = Math.sin(Math.min(Math.max(l.lvl, 0), 1) * Math.PI), b = l.mode === 'burst';
    gl.uniform1f(U.mode, b ? 1 : 0); gl.uniform3fv(U.C, hex(l.color)); gl.uniform1f(U.dir, l.dir > 0 ? 1 : -1); gl.uniform1f(U.lvl, l.lvl); gl.uniform1f(U.amp, (H * .018 + 10) * (.35 + calm));
    if (b){ gl.uniform3fv(U.G, hex(l.ring)); gl.uniform3f(U.O, l.x, l.y, Math.hypot(Math.max(l.x, W - l.x), Math.max(l.y, H - l.y)) * 1.12 * l.f); } gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  let W = 0, H = 0, base = '#5fb63a', layers = [], dirty = true, time = 0;

  function size(){
    const d = D = Math.min(1.5, Math.max(1, devicePixelRatio || 1));
    W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    if (gl) gl.viewport(0, 0, cv.width, cv.height); else cx.setTransform(d, 0, 0, d, 0, 0);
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
  let scr = null; const PAD = 60; // هامش حول الكلمة حتى ما تنقص النقاط والأطراف
  function scrub(a, b, f, mode, dir = 1, o = {}){
    if (layers.length) return false;
    if (f <= 0 || f >= 1){ const c = f <= 0 ? a : b; if (scr || base !== c){ scr = null; base = c; dirty = true; } return true; }
    base = a; scr = {color: b, dir, lvl: -.09 + f * 1.18, f, mode, ring: o.ring || b, x: (o.x ?? .5) * W, y: (o.y ?? .52) * H}; return true;
  }
  const radius = (l, a) => Math.hypot(Math.max(l.x, W - l.x), Math.max(l.y, H - l.y)) * 1.12 * l.f * (1 + .05 * Math.sin(a * 5 + time * 2.4) + .03 * Math.sin(a * 9 - time * 3.1));
  function blob(l, k, color, alpha){
    cx.globalAlpha = alpha; cx.fillStyle = color; cx.beginPath();
    for (let i = 0; i <= 72; i++){ const a = i / 72 * Math.PI * 2, r = radius(l, a) * k; cx.lineTo(l.x + Math.cos(a) * r, l.y + Math.sin(a) * r); }
    cx.fill(); cx.globalAlpha = 1;
  }
  // قص مستطيل بخط الموجة: neu الجزء اللي وصله اللون الجديد، old الباقي. false يعني الجزء كله مخفي، و'none' يعني كله ظاهر
  function clip([x0, y0, x1, y1]){
    if (!scr || scr.mode !== 'rise') return {neu: false, old: 'none'};
    const up = scr.dir > 0, calm = Math.sin(Math.min(Math.max(scr.lvl, 0), 1) * Math.PI), amp = (H * .018 + 10) * (.35 + calm), base = up ? H - scr.lvl * H : scr.lvl * H, pts = [], w = x1 - x0, h = y1 - y0;
    if (base - amp * 1.45 > y1) return up ? {neu: false, old: 'none'} : {neu: 'none', old: false};
    if (base + amp * 1.45 < y0) return up ? {neu: 'none', old: false} : {neu: false, old: 'none'};
    for (let x = 0; ; x += 44){ const q = Math.min(x, w), X = q + x0; pts.push((q - PAD).toFixed() + 'px ' + (base - y0 - PAD + Math.sin(X * .0052 + time * 3.1) * amp + Math.sin(X * .0131 - time * 4.3) * amp * .42).toFixed(1) + 'px'); if (q === w) break; }
    const e = pts.join(','), low = `polygon(${e},${w}px ${h}px,${-PAD}px ${h}px)`, high = `polygon(${e},${w}px ${-PAD - 2}px,${-PAD}px ${-PAD - 2}px)`; return up ? {neu: low, old: high} : {neu: high, old: low};
  }
  function draw(dt){
    if (scr){
      time += dt; if (gl){ clear(base); quad(scr); return; } cx.fillStyle = base; cx.fillRect(0, 0, W, H);
      if (scr.mode === 'burst'){ blob(scr, 1.2, scr.ring, 1); blob(scr, 1.08, '#fff', .55); blob(scr, 1, scr.color, 1); }
      else { edge(scr, H * .055, scr.color, .35); edge(scr, H * .026, '#fff', .22); edge(scr, 0, scr.color, 1); }
      return;
    }
    if (!layers.length && !dirty) return;
    time += dt; if (gl){ clear(base); layers.forEach(quad); dirty = false; return; }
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
