/* ربط السكرول باللون والموديلات والنصوص */
(function(){
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, TAU = Math.PI * 2;
  const clamp = gsap.utils.clamp(0, 1), lerp = (a, b, t) => a + (b - a) * t, smooth = t => t * t * (3 - 2 * t);
  const byId = Object.fromEntries(HALA.colors.map(c => [c.id, c]));
  const wide = matchMedia('(min-width:821px)');

  /* ---------- اللون ---------- */
  // الحبر واللون الكبير ينحسبون من لون المشهد
  function theme(bg){
    const [r, g, b] = gsap.utils.splitColor(bg), lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    const L = .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b), [h, s] = gsap.utils.splitColor(bg, true), dark = L < .2;
    return {ink: dark ? `hsl(${h} ${Math.min(s, 70)}% 95%)` : `hsl(${h} ${Math.min(s + 10, 75)}% 11%)`,
      word: dark ? `hsl(${h} ${Math.min(s, 48)}% ${Math.min(74, 50 + L * 120)}%)` : L > .62 ? `hsl(${h} ${Math.min(s + 10, 90)}% ${L > .75 ? 60 : 97}%)` : '#ffffff'};
  }
  const themes = {}, themeOf = bg => themes[bg] || (themes[bg] = theme(bg));
  // يلوّن قسم أو طبقة، وما يلمس الصفحة إلا إذا تغيّر اللون فعلاً
  function paint(el, bg){ if (el._bg === bg) return; el._bg = bg; const t = themeOf(bg); el.style.setProperty('--bg', bg); el.style.setProperty('--ink', t.ink); el.style.setProperty('--word', t.word); if (el === root) $('meta[name=theme-color]').content = bg; }
  // الجولات تلوّن الشريط العلوي فقط لأن أقسامها تلوّن نفسها، والصفحة كلها تتلوّن مرة وحدة لما نبدّل قسم
  const topBar = $('.top'), page = bg => { paint(root, bg); paint(topBar, bg); };
  let world = '', swap = null, picked = HALA.colors[0], step = -1, flavor = HALA.flavors[5];
  const PLASTIC = '#dfe8e4', CLEAN = '#1f7fc4';
  function setWorld(bg, dir, instant){
    if (bg === world && !Water.scrubbing) return page(bg); world = bg; Water.fill(bg, dir, instant);
    // النص يبدّل لونه لحظة ما توصل الموجة لنص الشاشة
    if (swap) swap.kill();
    const apply = () => page(bg);
    if (instant) apply(); else swap = gsap.delayedCall(.42, apply);
  }
  const dyeMain = (hex, now) => { if (S) main.to(hex, now); };

  /* ---------- المسرح ---------- */
  let lenis = null, S = null, main, statics = [], juices = [], sodaM; const objs = {};
  const spin = {v: 0, to: 0}, drag = {x: 0, on: false}, intro = {y: 0, s: 1}, mouse = {x: 0, y: 0, sx: 0, sy: 0};
  const slot = n => $(`[data-slot="${n}"]`);
  function holder(m){ // يمركز الموديل حول منتصفه حتى يدور بشكل طبيعي
    const h = new THREE.Group(), p = new THREE.Group(); p.add(h); h.add(m.g); m.g.position.y = -(m.cy ?? m.h / 2); S.scene.add(p); return Object.assign(m, {p, turn: h});
  }
  function build(){
    S = Models.studio($('#stage'));
    main = holder(Models.bottle({color: byId.laser.bottle}));
    objs.s500 = holder(Models.bottle({h: 3.15, color: byId.pink.bottle}));
    objs.s1200 = holder(Models.bottle({h: 5, r: .86, color: byId.pine.bottle}));
    sodaM = objs.soda = holder(Models.soda());
    objs.mahboob = holder(Models.mahboob()); objs.thermos = holder(Models.thermos()); objs.classic = holder(Models.classic()); objs.mug = holder(Models.mug()); objs.logo = holder(Models.logo());
    const rot = {s500: [.09, .12], s1200: [.09, .12], soda: [.13, -.62], mahboob: [.16, .1], thermos: [.1, .1], classic: [.1, .1], mug: [.18, .1], logo: [0, 0]};
    const home = {s500: 'sizes', s1200: 'sizes', soda: 'soda', logo: 'end'};
    statics = Object.keys(objs).map(k => ({k, m: objs[k], el: slot(k), rot: rot[k], sec: home[k] || 'family'}));
    juices = HALA.flavors.map(f => { const j = holder(Models.juice(() => LABELS[f.img])); j.p.visible = false; j.ready = t => { S.r.initTexture(t); sig = ''; }; return j; });
    Swarm.init(S);
    // تحضير كل الشيدرات والخامات قبل العرض حتى ما يقطّع أول سكرول
    main.open(.6); S.r.compile(S.scene, S.cam); S.r.render(S.scene, S.cam); main.open(0); S.r.clear();
  }

  /* ---------- محطات السكرول ---------- */
  const sec = {}, keys = [
    {n: 'colors', rot: [.08, 0, 0],     slot: 'colors', floor: 1},
    {n: 'parts',  rot: [.1, -.74, 0],   slot: 'parts'},
    {n: 'sizes',  rot: [.09, .12, 0],   slot: 'sizes', floor: 1}
  ], heroKey = {n: 'hero', rot: [.12, .1, -.2], slot: 'hero', el: slot('hero')}, planetKey = {n: 'planet', rot: [.09, .1, 0], slot: 'planet', el: slot('planet')};
  keys.forEach(k => k.el = slot(k.slot));
  let stops = [], vh = innerHeight;
  function measure(){
    vh = innerHeight; const y = scrollY;
    $$('main > section').forEach(s => { const r = s.getBoundingClientRect(); sec[s.id] = {top: r.top + y, bot: r.bottom + y}; });
    keys.forEach(k => { k.a = sec[k.n].top; k.b = Math.max(k.a, sec[k.n].bot - vh); });
    const at = s => sec[s].top - vh * .5;
    stops = [{y: -1, id: 'hero'}, ...['vision', 'colors', 'parts', 'sizes', 'soda', 'juice', 'family', 'planet', 'end'].map(id => ({y: at(id), id}))];
    const ps = $('.planet-scroll').getBoundingClientRect(); planetEnd = ps.bottom + y - vh;
    sig = '';
  }
  /* ---------- جولة مثبّتة: السكرول يمشي بين n محطة ---------- */
  // حركة عادية: يتبع السكرول بنعومة. قفزة بعيدة: انتقال واحد مباشر، حتى الشاشة ما تومض بكل الألوان
  function tour(id, n){
    const o = {a: 0, b: 0, f: 0, disp: 0, off: 0, turn: 0, jump: null};
    const span = () => Math.max(1, sec[id].bot - vh - sec[id].top);
    o.T = y => clamp((y - sec[id].top) / span()) * (n - 1);
    o.go = i => { i = Math.max(0, Math.min(n - 1, i)); const y = sec[id].top + i / (n - 1) * span(), far = Math.abs(i - o.disp) > 2; if (lenis) lenis.scrollTo(y, far ? {immediate: true, force: true} : {duration: .9}); else scrollTo(0, y); };
    o.snap = y => { o.disp = o.a = o.b = Math.round(o.T(y)); o.f = 0; o.off = 0; o.turn = o.disp; o.jump = null; };
    o.update = (y, dt) => {
      const T = o.T(y), j = o.jump;
      if (j){ j.t = Math.min(1, j.t + dt / .9); const f = smooth(j.t), s = Math.sign(j.b - j.a); o.a = j.a; o.b = j.b; o.f = f; o.turn = j.a + o.off + s * f; if (j.t === 1){ o.off += j.a + s - j.b; o.disp = j.b; o.jump = null; } return; }
      if (Math.abs(T - o.disp) > 2.2){ const a = Math.round(o.disp), b = Math.round(T); if (a !== b){ o.jump = {a, b, t: 0}; return; } }
      o.disp += (T - o.disp) * (1 - Math.exp(-dt * 11)); if (Math.abs(T - o.disp) < .001) o.disp = T;
      o.a = Math.min(n - 1, Math.floor(o.disp)); o.b = Math.min(n - 1, o.a + 1); o.f = o.a === o.b ? 0 : smooth(clamp((o.disp - o.a - .16) / .68)); o.turn = o.a + o.f + o.off;
    };
    return o;
  }
  const colT = tour('colors', HALA.colors.length), juT = tour('juice', HALA.flavors.length);

  function goStep(i, dir, now){
    step = i; const id = stops[i].id;
    if (id === 'colors'){ colT.snap(scrollY); showPick(HALA.colors[colT.a]); layersC(); }
    if (id === 'juice'){ juT.snap(scrollY); layersJ(); }
    if (id === 'sizes' && S) [['s500', 'pink', 'mint'], ['s1200', 'pine', 'sunflower']].forEach(([k, own, alt]) => objs[k].to(byId[picked.id === own ? alt : own].bottle, true));
    const own = picked.bottle, [bg, bottle] = {hero: [byId.laser.bg, byId.laser.bottle], vision: ['#0d534d'], colors: [picked.bg, picked.bottle], parts: [byId[picked.id === 'night' ? 'pine' : 'night'].bg, own], sizes: ['#f6df8a', own],
      soda: [flavor.bg], juice: [HALA.flavors[juT.a].bg], family: ['#f3efe9'], planet: [planetState().boom > .5 ? CLEAN : PLASTIC, byId.laser.bottle], end: ['#5fb63a']}[id];
    setWorld(bg, dir, now); if (bottle) dyeMain(bottle, now);
  }

  /* ---------- الألوان ---------- */
  const cA = {i: -1, back: $('#cBackA'), front: $('#cFrontA')}, cB = {i: -1, back: $('#cBackB'), front: $('#cFrontB')}, colorsEl = $('#colors'), sized = {};
  function dress(l, i){ if (l.i === i) return; l.i = i; const c = HALA.colors[i], w = l.back.firstElementChild; paint(l.back, c.bg); paint(l.front, c.bg); w.textContent = c.name; layWord(w, c.name, 'c' + i, zoneC); }
  function show(l, el, on, clip){ const v = on ? 'visible' : 'hidden', k = el === l.back ? 'b' : 'f'; if (l[k + 'v'] !== v){ l[k + 'v'] = v; el.style.visibility = v; } clip = clip || 'none'; if (l[k + 'c'] !== clip){ l[k + 'c'] = clip; el.style.clipPath = clip; } }
  function layersC(){
    const {a, b, f} = colT, mid = f > 0 && f < 1; dress(cA, f >= 1 ? b : a); if (mid) dress(cB, b);
    const c = mid ? Water.clip() : null; show(cA, cA.back, true, c && c.above); show(cB, cB.back, !!c, c && c.below);
    // العنوان ينقص فقط لما توصله الموجة
    const t = c && f > .62 ? c : null; show(cA, cA.front, true, t && t.above); show(cB, cB.front, !!t, t && t.below);
    paint(colorsEl, HALA.colors[f > .27 ? b : a].bg);
  }
  function showPick(c){
    if (picked === c && rack.dataset.on) return; picked = c; rack.dataset.on = 1; $('#colorName').textContent = c.name;
    [...rack.children].forEach(b => { const on = b.dataset.id === c.id; b.setAttribute('aria-pressed', on); if (on && rack.scrollWidth > rack.clientWidth + 4) rack.scrollBy({left: b.getBoundingClientRect().left + b.offsetWidth / 2 - innerWidth / 2, behavior: 'smooth'}); });
  }
  function frameColors(y, dt){
    if (Water.busy) return; colT.update(y, dt); const {a, b, f} = colT, A = HALA.colors[a], B = HALA.colors[b];
    if (!Water.scrub(A.bg, B.bg, f, 'rise')) return;
    if (S) main.blend(f >= 1 ? B.bottle : A.bottle, f <= 0 ? A.bottle : B.bottle); layersC(); showPick(f > .5 ? B : A);
    world = (f > .86 ? B : A).bg; paint(topBar, world);
  }
  const rack = $('#rack');
  rack.innerHTML = HALA.colors.map((c, i) => `<button type="button" data-id="${c.id}" aria-pressed="false" aria-label="${c.name}" title="${c.name}"><i style="background-position:${i / (HALA.colors.length - 1) * 100}% 0"></i></button>`).join('');
  rack.addEventListener('click', e => { const b = e.target.closest('button'); if (b) colT.go([...rack.children].indexOf(b)); });
  rack.addEventListener('keydown', e => { const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (!d) return; e.preventDefault(); const n = Math.max(0, Math.min(16, HALA.colors.indexOf(picked) + d)); rack.children[n].focus({preventScroll: true}); colT.go(n); });

  /* ---------- مقاس الكلمات الكبيرة ---------- */
  function fitWord(el, room = .93, tall = .62){
    el.style.wordSpacing = el.textContent.includes(' ') ? '.75em' : ''; // حتى القنينة توقف بين الكلمتين
    const h = el.style.getPropertyValue('--h'); el.style.setProperty('--h', 100); el.style.fontSize = '200px';
    const w = el.offsetWidth; el.style.fontSize = Math.min(200 * root.clientWidth * room / w, innerHeight * tall) + 'px'; if (h) el.style.setProperty('--h', h);
  }

  // الاسم ياخذ المساحة الفارغة بالضبط، والقنينة توقف بين الكلمتين. النتيجة تنحفظ حتى ما تنحسب مرتين
  const pen = document.createElement('canvas').getContext('2d');
  const probe = document.body.appendChild(Object.assign(document.createElement('p'), {className: 'giant', ariaHidden: 'true'})); probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;font-size:200px;contain:layout;--h:100'; // قياس بعيد عن الصفحة
  function sizeWord(txt, key, zone){
    if (sized[key]) return sized[key];
    const gap = txt.indexOf(' '), cw = root.clientWidth, zk = key[0] + 'zone', [a, z] = sized[zk] || (sized[zk] = zone());
    pen.font = '700 200px "Readex Pro"'; const m = pen.measureText(txt), up = m.actualBoundingBoxAscent, ink = up + m.actualBoundingBoxDescent, fa = m.fontBoundingBoxAscent, base = 100 + (fa - m.fontBoundingBoxDescent) / 2;
    probe.style.wordSpacing = gap > 0 ? '.9em' : ''; probe.textContent = txt; const b = probe.getBoundingClientRect(); let mid = b.width / 2, half = mid;
    if (gap > 0){ const g = document.createRange(); g.setStart(probe.firstChild, gap); g.setEnd(probe.firstChild, gap + 1); const r = g.getBoundingClientRect(); mid = r.left + r.width / 2 - b.left; half = Math.max(mid, b.width - mid); }
    const size = Math.min(200 * cw * .46 / half, 200 * (z - a) / ink), k = size / 200;
    return sized[key] = [size + 'px', cw / 2 - mid * k + 'px', (a + z) / 2 - (base - up + ink / 2) * k + 'px', gap > 0 ? '.9em' : ''];
  }
  function layWord(el, txt, key, zone){ el.style.setProperty('--h', 100); [el.style.fontSize, el.style.left, el.style.top, el.style.wordSpacing] = sizeWord(txt, key, zone); }
  // كل الكلمات تنقاس بوقت الفراغ، حتى أول مرور بالألوان ما يتقطع
  let warmId = 0;
  function warm(){
    const all = [...HALA.colors.map((c, i) => [c.name, 'c' + i, zoneC]), ...HALA.flavors.map((c, i) => [c.name, 'j' + i, zoneJ])], id = ++warmId, idle = window.requestIdleCallback || (f => setTimeout(f, 30));
    const next = () => { if (id !== warmId || !all.length) return; sizeWord(...all.shift()); idle(next); }; idle(next);
  }
  const inPin = (el, side) => el.getBoundingClientRect()[side] - el.closest('.pin').getBoundingClientRect().top;
  const zoneC = () => [inPin($('#colorsTitle'), 'bottom') + 18, inPin($('.color-buy'), 'top') - 18];
  const zoneJ = () => { const a = inPin($('.juice-head'), 'bottom') + 14; return [a, wide.matches ? inPin($('.juice-facts'), 'top') - 24 : a + vh * .2]; };

  /* ---------- عصاري ---------- */
  const jA = $('#jA'), jB = $('#jB'), juiceEl = $('#juice'), jd = {x: 0};
  function layersJ(){
    const {a, b, f} = juT, w = root.clientWidth, end = f >= 1;
    [[jA, end ? b : a, -f], [jB, b, 1 - f]].forEach(([el, i, x], k) => {
      const on = k === 0 || (f > 0 && !end); el.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      if (el._i !== i){ el._i = i; const g = HALA.flavors[i]; el.textContent = g.name; paint(el, g.bg); layWord(el, g.name, 'j' + i, zoneJ); } el.style.transform = `translate3d(${end ? 0 : x * w * 1.05}px,0,0)`; });
    const c = HALA.flavors[f > .5 ? b : a]; paint(juiceEl, c.bg); if ($('#juiceName').textContent !== c.name){ $('#juiceName').textContent = c.name; $('#juicePct').textContent = c.pct + '%'; }
  }
  function frameJuice(y, dt){
    if (Water.busy) return; juT.update(y, dt); const {a, b, f} = juT, A = HALA.flavors[a].bg, B = HALA.flavors[b].bg;
    if (!Water.scrub(A, B, f, 'burst')) return; layersJ(); world = f > .7 ? B : A; paint(topBar, world);
  }
  function wheel3D(y, t){ // العبوات على محيط دائرة كبيرة، والسكرول يدوّرها
    const o = $('.juice-ui').getBoundingClientRect(), big = wide.matches, bh = vh * (big ? .7 : .4), R = S.W * (big ? .8 : .95), cy = vh * (big ? .5 : .5), enter = 1 - smooth(clamp(1 - (sec.juice.top - y) / vh)), pos = juT.a + (juT.b - juT.a) * juT.f; let id = '';
    juices.forEach((j, i) => {
      const d = i - pos, g = d * 40 + enter * 150 + jd.x, on = Math.abs(g) < 85; j.p.visible = on; if (!on) return; const r = g * Math.PI / 180, k = 1 - Math.min(Math.abs(g) / 40, 1) * .24, px = bh * k;
      put(j, {left: o.left + o.width / 2 + R * Math.sin(r) - px / 2, top: o.top + cy + R * (1 - Math.cos(r)) - px / 2, width: px, height: px}); j.p.rotation.z = -r;
      j.turn.rotation.set(.07 + mouse.sy * .06, Math.max(-.75, Math.min(.75, Math.sin(t * .9) * .2 + d * .7 + mouse.sx * .3 + jd.x * .012)), 0); id += g.toFixed(2) + j.turn.rotation.y.toFixed(3) + j.p.position.y.toFixed(3);
    }); return id;
  }

  /* ---------- الأكواب: لوح لوح ---------- */
  const panels = $$('.panel'), panelBox = $('.panels'), fam = panels.map(() => ({ap: 0, act: 0, q: 0}));
  function frameFamily(y){
    const q = clamp((y - sec.family.top) / Math.max(1, sec.family.bot - vh - sec.family.top)) * 4.5, free = q > 4.4; let id = '';
    panels.forEach((p, i) => {
      const ap = i ? smooth(clamp((q - i + .08) / .5)) : 1, act = (i ? ap : 1) * (1 - smooth(clamp((q - i - .92) / .5))), g = (ap * (1 + act * 3.4)).toFixed(4); fam[i] = {ap, act, q: q - i};
      if (p._g !== g){ p._g = g; p.style.flexGrow = g; p.style.setProperty('--a', act.toFixed(3)); } id += g; });
    if (panelBox._f !== free){ panelBox._f = free; panelBox.classList.toggle('free', free); } return id;
  }

  /* ---------- البيئة: قناني النص لتر مقابل 750 مل بكل تعبئة، على 365 يوم ---------- */
  const perYear = n => Math.round(n * 750 / 500 * 365), times = ['', 'مرة وحدة', 'مرتين', 'ثلاث مرات', 'أربع مرات']; let refills = 2, planetSig = '', planetEnd = 1;
  function planetState(){ const p = clamp((scrollY - sec.planet.top) / Math.max(1, planetEnd - sec.planet.top)), pre = clamp((scrollY - sec.planet.top + vh * .35) / (vh * .35));
    return {p, pile: Math.min(1, pre * .12 + p / .5 * .88), dive: clamp((p - .56) / .13), boom: clamp((p - .675) / .22)}; }
  function framePlanet(o){
    const n = Swarm.count, clean = o.boom > .3, landed = clean ? 1 : Math.round(n * clamp((o.pile - .22) / .78)), key = landed + '|' + clean + refills; if (key === planetSig) return; planetSig = key;
    $('#planetNum').textContent = landed.toLocaleString('en-US'); $('#planetTxt').textContent = clean ? 'قنينة هلا' : 'قنينة بلاستك بالسنة';
    $('#planetSub').textContent = clean ? `تعبّيها ${times[refills]} باليوم، وتكفّي بدال ${n.toLocaleString('en-US')} قنينة.` : `إذا تشرب ${(refills * .75).toLocaleString('en-US')} لتر باليوم من قناني نص لتر.`;
  }
  const planetPin = $('.planet .pin');
  const layPlanet = () => Swarm.layout(S ? S.W : innerWidth, vh, Math.max(inPin($('.planet-copy'), 'bottom'), inPin($('.planet-ask'), 'bottom')) + (wide.matches ? 34 : 18));
  $('#refills').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#refills button').forEach(x => x.setAttribute('aria-pressed', x === b)); refills = +b.textContent; Swarm.set(perYear(refills)); planetSig = ''; });

  /* ---------- كل إطار ---------- */
  const v3 = window.THREE && new THREE.Vector3();
  function put(m, r, k = 1, floor = 0, z = 0){ // floor: 1 يوقّف الموديل على أسفل الخانة
    const u = S.VIEW / S.H, s = Math.min(r.height * u / m.h, r.width * u / (m.w || 2.2)) * k;
    m.p.position.z = z; m.p.scale.setScalar(s); m.p.position.x = (r.left + r.width / 2 - S.W / 2) * u;
    m.p.position.y = (S.H / 2 - r.top - r.height / 2) * u - floor * (r.height * u - m.h * s) / 2;
  }
  const mix = (a, b, t) => ({left: lerp(a.left, b.left, t), top: lerp(a.top, b.top, t), width: lerp(a.width, b.width, t), height: lerp(a.height, b.height, t)});
  const bar = $('.top'); let lastY = 0, sig = '', busy = false, draws = 0, still = 0;
  const back = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;
  function frame(t, ms){
    const dt = Math.min(ms, 60) / 1000, y = scrollY;
    let i = 0; while (i < stops.length - 1 && stops[i + 1].y <= y) i++;
    if (i !== step) goStep(i, i > step ? 1 : -1, step < 0);
    const at = stops[step].id, po = planetState(); if (at === 'colors') frameColors(y, dt); else if (at === 'juice') frameJuice(y, dt);
    else if (at === 'planet' && !Water.busy){ Water.scrub(PLASTIC, CLEAN, po.boom, 'burst'); world = po.boom > .55 ? CLEAN : PLASTIC; paint(planetPin, world); paint(topBar, world); }
    Water.draw(dt);
    if (Math.abs(y - lastY) > 6){ bar.classList.toggle('away', y > lastY && y > vh * .4); bar.classList.toggle('solid', y > vh * .4); lastY = y; }
    const near = n => sec[n].top < y + vh * 1.1 && sec[n].bot > y - vh * .1, inParts = near('parts'), open = inParts ? partsAt(y) : 0;
    const famId = near('family') ? frameFamily(y) : ''; if (near('planet')) framePlanet(po);
    if (!S) return;
    mouse.sx += (mouse.x - mouse.sx) * .07; mouse.sy += (mouse.y - mouse.sy) * .07;

    // صبغة القنينة تتبع خط الماي
    const ed = Water.edgeNow();
    if (ed){ busy = true; S.line.split.value.set(ed.up * S.ratio, ed.dir); S.line.wave.value.set(ed.amp, ed.t, S.ratio); } else if (busy){ busy = false; if (at !== 'colors') main.settle(); }

    // القنينة الرئيسية: بالواجهة، وبعدها ألوان ثم أجزاء ثم أحجام، وتختم بقسم البيئة
    let a = keys[0], b = a, k = 0, enter = 0, id = '';
    const inHero = y < sec.hero.bot, inPlanet = y > sec.planet.top - vh, seen = inHero || (inPlanet && po.dive > 0 && near('planet')) || (y > sec.colors.top - vh && y < sec.sizes.bot + 60);
    if (inHero) a = b = heroKey; else if (inPlanet) a = b = planetKey;
    else { for (let j = 0; j < keys.length; j++) if (y >= keys[j].a){ a = b = keys[j]; k = 0; if (y > a.b && keys[j + 1]){ b = keys[j + 1]; k = clamp((y - a.b) / (b.a - a.b)); } }
      enter = 1 - smooth(clamp(1 - (sec.colors.top - y) / vh)); }
    main.p.visible = seen;
    const colTurn = colT.turn * Math.PI, faceTurn = Math.round(colTurn / TAU + .01) * TAU;
    if (seen){
      const ra = a.el.getBoundingClientRect(), e = smooth(k), r = a === b ? ra : mix(ra, b.el.getBoundingClientRect(), e), fl = lerp(a.floor || 0, b.floor || 0, e), out = inHero ? y / vh : 0;
      main.open(open); main.h = main.top + 2.1 * open; main.g.position.y = -(main.top / 2 + open * .2);
      put(main, r, intro.s * (1 - enter * .25), fl); if (inPlanet) main.p.position.y += (1 - po.dive ** 2) * S.VIEW * 1.15; main.p.position.y += intro.y + (fl ? 0 : Math.sin(t * 1.1) * .05 * (1 - fl));
      const q = n => lerp(a.rot[n], b.rot[n], e), sway = (a.n === 'colors' && a === b) || inHero ? Math.sin(t * .8) * .14 : 0, turned = inHero ? 0 : inPlanet ? po.dive * TAU + Math.sin(po.boom * Math.PI) * .5 : a.n === 'colors' ? lerp(colTurn, faceTurn, e) : faceTurn;
      main.turn.rotation.set(q(0) + mouse.sy * .06, q(1) + turned + spin.v + drag.x + sway + mouse.sx * .16 + (a === b ? 0 : e * TAU) - enter * 3.4 + out * .9, 0);
      main.p.rotation.z = q(2) + Math.sin(k * Math.PI) * .22 * (b.n === 'colors' ? 1 : -1) + enter * .3;
      id = main.p.position.x.toFixed(3) + main.p.position.y.toFixed(3) + main.p.scale.x.toFixed(3) + main.turn.rotation.y.toFixed(3) + main.turn.rotation.x.toFixed(3) + open.toFixed(3);
    }
    for (const s of statics){
      s.m.p.visible = false; if (!near(s.sec)) continue;
      const q = s.el.getBoundingClientRect(); if (q.top > vh + 60 || q.bottom < -60 || q.width < 4 || q.height < 4) continue; s.m.p.visible = true;
      if (s.sec === 'family'){ const w = fam[panels.indexOf(s.el.parentNode)], h = matchMedia('(hover:hover)').matches && panelBox._f && s.el.parentNode.matches(':hover'); s.hv = (s.hv || 0) + ((h ? 1 : 0) - (s.hv || 0)) * .1;
        put(s.m, q, (.8 + .2 * Math.max(w.act, s.hv)) * (.4 + .6 * w.ap), 1); s.m.turn.rotation.set(s.rot[0], s.rot[1] + (1 - w.ap) * 4 + smooth(clamp(w.q)) * TAU + s.hv * .9 + mouse.sx * .22, 0); s.m.p.rotation.z = w.act * .05;
      } else {
        const prog = clamp((vh - q.top) / (vh * .75)), left = 1 - smooth(prog), pop = s.k === 'logo' || s.k === 'soda' ? 1 : .55 + .45 * back(prog);
        put(s.m, q, (s.k === 'soda' ? .97 : 1) * pop, s.k === 'logo' ? 0 : 1);
        if (s.k === 'logo'){ s.m.draw(clamp((vh * 1.02 - q.top) / (vh * .85))); s.m.turn.rotation.set(mouse.sy * .25, mouse.sx * .5 + Math.sin(t * .6) * .16 + left * .9, 0); }
        else s.m.turn.rotation.set(s.rot[0], s.rot[1] + left * 3 + mouse.sx * .22, 0);
      }
      if (s.m.tick){ s.m.tick(dt, t); id += t; }
      id += s.k + s.m.p.position.x.toFixed(3) + s.m.p.position.y.toFixed(3) + s.m.p.scale.x.toFixed(3) + s.m.turn.rotation.y.toFixed(3) + s.m.turn.rotation.x.toFixed(3);
    }
    if (near('juice')) id += wheel3D(y, t); else juices.forEach(j => j.p.visible = false);
    if (near('planet')) id += Swarm.draw(po.pile, po.boom, sec.planet.top > y ? sec.planet.top - y : Math.min(0, planetEnd - y)); else Swarm.hide();
    id += famId;
    if (inParts) leaders(open);
    // ما نرسم إلا إذا تغيّر شي
    if (ed || tinting) id += t;
    if (id === sig){ if (++still === 12 && S.rest(true)) S.r.render(S.scene, S.cam); return; }
    if (still >= 12) S.rest(false); else S.watch(ms);
    still = 0; sig = id; draws++; S.r.render(S.scene, S.cam);
  }

  /* ---------- تفكيك القنينة ---------- */
  const calls = $$('.call'), svg = $('#leaders'), shown = [0, 0, 0, 0];
  const lines = calls.map(() => { const p = svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path')); p.setAttribute('pathLength', 1); p.style.strokeDasharray = 1; return p; });
  function partsAt(y){
    const k = keys[1], p = (y - k.a) / Math.max(1, k.b - k.a), open = smooth(clamp((p + .06) / .24)) * (1 - smooth(clamp((p - .9) / .1)));
    const act = p < .2 ? 0 : p < .42 ? 1 : p < .62 ? 2 : 3, big = wide.matches && S;
    calls.forEach((c, i) => { c.classList.toggle('on', i === act); const v = big ? smooth(clamp((p - .1 - i * .15) / .1)) : 1; if (v === shown[i] && c.dataset.big === String(!!big)) return; shown[i] = v; c.dataset.big = !!big;
      c.style.opacity = big ? v : ''; c.style.transform = big ? `translateY(${(1 - v) * 26}px)` : ''; c.style.visibility = big ? (v > .01 ? 'visible' : 'hidden') : ''; });
    return open;
  }
  function leaders(open){
    const on = wide.matches && open >= .05; svg.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
    const o = svg.getBoundingClientRect(), rs = calls.map(c => c.getBoundingClientRect()); main.p.updateMatrixWorld(true);
    calls.forEach((c, i) => {
      const [obj, x, yy, z] = main.anchors[c.dataset.part](); v3.set(x, yy, z); obj.localToWorld(v3); v3.project(S.cam);
      const px = (v3.x * .5 + .5) * S.W - o.left, py = (-.5 * v3.y + .5) * S.H - o.top, r = rs[i], fromLeft = r.left < S.W / 2;
      const x0 = (fromLeft ? r.right + 10 : r.left - 10) - o.left, y0 = r.top - o.top + 22, dx = px - x0;
      const p = lines[i], loop = Math.min(26, Math.abs(dx) * .12) * Math.sign(dx), mx = x0 + dx * .42, my = y0 + (py - y0) * .3;
      // خط بلفّة صغيرة، من روح شعار هلا
      p.setAttribute('d', `M${x0} ${y0}C${x0 + dx * .2} ${y0} ${mx + loop} ${my + 8} ${mx + loop} ${my - 14}C${mx + loop} ${my - 34} ${mx - loop} ${my - 34} ${mx - loop} ${my - 12}C${mx - loop} ${my + 22} ${px - dx * .25} ${py} ${px} ${py}`);
      p.style.strokeDashoffset = 1 - shown[i] * Math.min(1, open * 1.2); p.style.opacity = shown[i] > .02 ? 1 : 0;
    });
  }

  /* ---------- المياه الغازية ---------- */
  let tinting = false;
  const fizz = () => { if (sodaM) sodaM.push(); const p = $('#press'); p.classList.add('on'); setTimeout(() => p.classList.remove('on'), 320); };
  function tint(f, d = .9){ if (!sodaM) return; const c = new THREE.Color(f.tint), u = sodaM.tint; tinting = true; gsap.to(u.c.value, {r: c.r, g: c.g, b: c.b, duration: d, onComplete(){ tinting = false; sig = ''; }}); gsap.to(u.core, {value: .62, duration: d}); }
  // كل كبسة: فقاعات ونكهة جديدة
  $('#press').addEventListener('click', () => { flavor = HALA.flavors[(HALA.flavors.indexOf(flavor) + 1) % HALA.flavors.length]; setWorld(flavor.bg, 1); tint(flavor); fizz(); });

  /* ---------- القائمة ---------- */
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  function toggleMenu(open){
    menuBtn.setAttribute('aria-expanded', open); if (lenis) open ? lenis.stop() : lenis.start(); gsap.killTweensOf([menu, '.menu nav a']);
    if (open){ menu.hidden = false; gsap.fromTo(menu, {clipPath: 'inset(0 0 100% 0)'}, {clipPath: 'inset(0 0 0% 0)', duration: .55, ease: 'power4.inOut'}); gsap.fromTo('.menu nav a', {yPercent: 70, opacity: 0}, {yPercent: 0, opacity: 1, duration: .6, stagger: .05, delay: .22, ease: 'power3.out'}); $('#menuClose').focus(); }
    else { gsap.to(menu, {clipPath: 'inset(0 0 100% 0)', duration: .4, ease: 'power3.inOut', onComplete(){ menu.hidden = true; }}); menuBtn.focus({preventScroll: true}); }
  }
  menuBtn.addEventListener('click', () => toggleMenu(true)); $('#menuClose').addEventListener('click', () => toggleMenu(false));
  menu.addEventListener('keydown', e => { if (e.key === 'Escape') toggleMenu(false); if (e.key !== 'Tab') return; const f = $$('a,button', menu), last = f[f.length - 1]; if (e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); f[0].focus(); } });

  /* ---------- السحب: تدور القنينة وترجع دائماً لوجه الشعار ---------- */
  let px = 0, sx = 0, swipe = false;
  ['#hero', '#colors'].forEach(s => { const el = $(s); el.style.touchAction = 'pan-y pinch-zoom';
    el.addEventListener('pointerdown', e => { if (e.target.closest('a,button,.rack')) return; drag.on = true; gsap.killTweensOf(drag); px = sx = e.clientX; swipe = s === '#colors' && e.pointerType !== 'mouse'; }); });
  addEventListener('pointermove', e => { const m = e.pointerType === 'mouse'; mouse.x = m ? e.clientX / innerWidth * 2 - 1 : 0; mouse.y = m ? e.clientY / innerHeight * 2 - 1 : 0;
    if (drag.on){ drag.x += (e.clientX - px) * .011; px = e.clientX; } }, {passive: true});
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { if (!drag.on) return; drag.on = false; if (swipe && Math.abs(px - sx) > 45) colT.go(HALA.colors.indexOf(picked) + (px > sx ? 1 : -1)); gsap.to(drag, {x: Math.round(drag.x / TAU) * TAU, duration: 1.1, ease: 'back.out(1.3)'}); }));

  let jx = null, jm = 0; const now = () => Math.round(juT.jump ? juT.jump.b : juT.disp);
  $('#wheel').addEventListener('pointerdown', e => { jx = e.clientX; jm = 0; gsap.killTweensOf(jd); });
  addEventListener('pointermove', e => { if (jx === null) return; jm = e.clientX - jx; jd.x = jm / innerWidth * (wide.matches ? 44 : 60); }, {passive: true});
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, e => { if (jx === null) return; jx = null; gsap.to(jd, {x: 0, duration: .8, ease: 'power3.out'});
    if (Math.abs(jm) > 40) juT.go(now() + (jm < 0 ? 1 : -1)); else if (k === 'pointerup' && Math.abs(jm) < 8){ const f = e.clientX / innerWidth; if (f > .7) juT.go(now() + 1); else if (f < .3) juT.go(now() - 1); } }));
  $('#juicePrev').addEventListener('click', () => juT.go(now() - 1)); $('#juiceNext').addEventListener('click', () => juT.go(now() + 1));

  /* ---------- سكرول ناعم ---------- */
  gsap.ticker.lagSmoothing(200, 33);
  if (window.Lenis){ lenis = new Lenis({lerp: .16}); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const el = $(a.getAttribute('href')); if (!menu.hidden) toggleMenu(false); if (!el || !lenis) return; e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); const done = () => { el.setAttribute('tabindex', '-1'); el.focus({preventScroll: true}); };
    if (Math.abs(el.getBoundingClientRect().top) < vh * 1.6) return lenis.scrollTo(el, {duration: 1.2, onComplete: done});
    // قسم بعيد: ستارة هلا تغطي، ننتقل، وتنكشف
    const w = $('#wipe'); gsap.killTweensOf(w); gsap.timeline().set(w, {visibility: 'visible', clipPath: 'inset(100% 0 0% 0)'}).to(w, {clipPath: 'inset(0% 0 0% 0)', duration: .45, ease: 'power3.inOut'})
      .add(() => { lenis.scrollTo(el, {immediate: true, force: true}); ScrollTrigger.update(); done(); }).to(w, {clipPath: 'inset(0% 0 100% 0)', duration: .55, ease: 'power3.inOut', delay: .3}).set(w, {visibility: 'hidden'}); }));

  /* ---------- البداية ---------- */
  const heroWord = $('.hero-word'), endWord = $('#endTitle');
  function fitAll(){ fitWord(heroWord, .95, wide.matches ? .98 : .4); Object.keys(sized).forEach(k => delete sized[k]); cA.i = cB.i = jA._i = jB._i = -1; warm(); }
  function texts(){
    // الرؤية: الكلمات تضوي وحدة وحدة مع السكرول، وخط الشعار ينرسم وراها
    const vt = SplitText.create('#visionText', {type: 'words'}), vs = {trigger: '#vision', start: 'top 55%', end: 'bottom bottom', scrub: .5};
    gsap.fromTo(vt.words, {opacity: .16, y: 24}, {opacity: 1, y: 0, stagger: .1, ease: 'none', scrollTrigger: vs});
    gsap.fromTo('#visionLine', {drawSVG: '0%'}, {drawSVG: '100%', ease: 'none', scrollTrigger: {trigger: '#vision', start: 'top 80%', end: 'bottom bottom', scrub: .5}});
    gsap.from('.juice-facts dl>div', {y: 60, opacity: 0, stagger: .09, duration: .8, ease: 'back.out(1.5)', scrollTrigger: {trigger: '.juice-facts', start: 'top 98%'}});
    $$('.size-row strong').forEach(el => { const node = el.firstChild, to = +node.data, o = {v: 0}; gsap.to(o, {v: to, duration: 1.3, ease: 'power3.out', onUpdate(){ node.data = Math.round(o.v / 10) * 10; }, scrollTrigger: {trigger: el, start: 'top 95%'}}); });
    $$('.keep li').forEach(el => gsap.from(el, {y: 80, opacity: 0, duration: .9, ease: 'power3.out', scrollTrigger: {trigger: el, start: 'top 94%'}}));
    gsap.from('.soda-copy>*:not(h2)', {y: 40, opacity: 0, stagger: .08, duration: .8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: {trigger: '.soda-copy', start: 'top 70%'}});
    gsap.from('#press', {scale: 0, duration: .9, ease: 'back.out(2)', clearProps: 'transform', scrollTrigger: {trigger: '#press', start: 'top 85%'}});
    $$('.vision h2,.sizes h2,.soda h2,.juice h2,.family h2,.parts h2').forEach(h => { const s = SplitText.create(h, {type: 'lines', mask: 'lines', linesClass: 'ln'});
      gsap.from(s.lines, {yPercent: 110, rotate: 3, transformOrigin: '100% 0%', duration: 1, stagger: .1, ease: 'power4.out', scrollTrigger: {trigger: h, start: 'top 88%'}}); });
    gsap.from(endWord, {'--h': 0, duration: 1.4, ease: 'elastic.out(1,.65)', scrollTrigger: {trigger: endWord, start: 'top 92%'}});
    gsap.from('.rack button', {yPercent: 60, opacity: 0, stagger: .025, duration: .6, ease: 'back.out(1.5)', clearProps: 'transform,opacity', scrollTrigger: {trigger: '#rack', start: 'top 98%'}});
    ScrollTrigger.create({trigger: '#press', start: 'top 60%', once: true, onEnter: fizz});
  }
  // ملصقات عصاري تنزل بعد الافتتاحية، وحدة وحدة حتى ما تأثر على الحركة
  function labels(){ if (!S) return; const sc = document.createElement('script'); sc.src = 'js/labels.js'; sc.onload = () => juices.forEach((j, i) => setTimeout(j.load, i * 120)); document.head.append(sc); }
  async function start(){
    const line = gsap.fromTo('#loaderLine', {drawSVG: '0%'}, {drawSVG: '100%', duration: .9, ease: 'power2.inOut'});
    await Promise.race([Promise.all([document.fonts.load('700 80px "Readex Pro"', 'هلا'), document.fonts.load('700 80px "Readex Pro"', 'HALA')]).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
    if (line.progress() < 1) await line;
    try { build(); tint(flavor, 0); } catch (err) { console.warn('3D غير متاح', err); S = null; root.classList.add('no-gl'); $$('.fallback').forEach(i => i.src = i.dataset.src); }
    gsap.set([heroWord, endWord], {'--h': 100}); gsap.set('.panel-word', {'--h': 60}); fitAll(); measure(); framePlanet(planetState()); layPlanet(); ScrollTrigger.addEventListener('refresh', measure);
    let w = innerWidth; let hh = innerHeight; addEventListener('resize', () => { // شريط عنوان الموبايل يغيّر الارتفاع شوية، ما نعيد البناء عليه
      if (innerWidth === w && Math.abs(innerHeight - hh) < 130 && !wide.matches) return;
      if (S) S.size(); w = innerWidth; hh = innerHeight; vh = innerHeight; fitAll(); measure(); layPlanet(); if (stops[step].id === 'colors') layersC(); if (stops[step].id === 'juice') layersJ(); });
    gsap.ticker.add(frame); window.halaStats = () => ({draws, ratio: S && S.ratio, info: S && {...S.r.info.render}});
    const L = $('#loader');
    intro.y = -6; intro.s = .8; spin.v = -4;
    gsap.timeline({onComplete(){ L.remove(); texts(); measure(); labels(); }})
      .to(L, {clipPath: 'inset(0 0 100% 0)', startAt: {clipPath: 'inset(0 0 0% 0)', animation: 'none'}, duration: .7, ease: 'power4.inOut'})
      .to(intro, {y: 0, s: 1, duration: 1.4, ease: 'expo.out'}, '-=.35').to(spin, {v: 0, duration: 1.7, ease: 'power3.out'}, '<')
      .fromTo(heroWord, {'--h': 0}, {'--h': 100, duration: 1.4, ease: 'elastic.out(1,.65)'}, '<.1')
      .from('.hero-copy>*,.top>*', {y: 26, opacity: 0, duration: .6, stagger: .05, ease: 'power3.out', clearProps: 'transform,opacity'}, '<.2');
  }
  start();
})();
