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
      word: dark ? `hsl(${h} ${Math.min(s, 48)}% ${Math.min(86, 66 + L * 110)}%)` : L > .62 ? `hsl(${h} ${Math.min(s + 10, 90)}% ${L > .75 ? 60 : 97}%)` : '#ffffff'};
  }
  const themes = {}, themeOf = bg => themes[bg] || (themes[bg] = theme(bg));
  HALA.flavors.forEach(f => { themes[f.bg] = {...theme(f.bg), word: f.word}; });
  // يلوّن قسم أو طبقة، وما يلمس الصفحة إلا إذا تغيّر اللون فعلاً
  function paint(el, bg){ if (el._bg === bg) return; el._bg = bg; const t = themeOf(bg); el.style.setProperty('--bg', bg); el.style.setProperty('--ink', t.ink); el.style.setProperty('--word', t.word); if (el === root) $('meta[name=theme-color]').content = bg; }
  // الجولات تلوّن الشريط العلوي فقط لأن أقسامها تلوّن نفسها، والصفحة كلها تتلوّن مرة وحدة لما نبدّل قسم
  const topBar = $('.top'), famEl = $('#family'), page = bg => { paint(root, bg); paint(topBar, bg); paint(famEl, bg);
    // القسم اللي طلعنا منه ياخذ ألوان الخلفية الجديدة، حتى كلامه يبقى مقروء وهو يختفي
    const now = stops[step] && stops[step].id; if (now !== 'juice') paint(juiceEl, bg); if (now !== 'colors'){ paint(colorsEl, bg); paint(cA.front, bg); } };
  let world = '', swap = null, picked = HALA.colors[0], step = -1, flavor = HALA.flavors[5], bodyHex = '';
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
    main = holder(Models.bottle({color: byId.laser.bottle, spare: true, cast: true})); main.cast.position.set(.42, -.3, -1.1); main.p.add(main.cast);
    objs.s500 = holder(Models.bottle({h: 3.15, color: byId.pink.bottle}));
    objs.s1200 = holder(Models.bottle({h: 5, r: .86, color: byId.pine.bottle}));
    sodaM = objs.soda = holder(Models.soda());
    objs.mahboob = holder(Models.mahboob()); objs.thermos = holder(Models.thermos()); objs.classic = holder(Models.classic()); objs.mug = holder(Models.mug()); objs.logo = holder(Models.logo());
    objs.kLid = holder(main.piece('lid', byId.sunflower.bottle)); objs.kBoot = holder(Object.assign(main.piece('boot', byId.laser.bottle), {cy: .48})); objs.kGas = holder(Models.gas()); objs.kYear = holder(Models.bottle({color: byId.mint.bottle})); objs.kYear.w = 1.5; objs.kBoot.h = 1.5;
    const rot = {s500: [.09, .12], s1200: [.09, .12], soda: [.13, -.62], mahboob: [.16, .1], thermos: [.1, .1], classic: [.1, .1], mug: [.18, .1], logo: [0, 0], kLid: [.42, .35], kBoot: [.42, 0], kGas: [.12, .1], kYear: [.1, Math.PI - .12]};
    const home = {s500: 'sizes', s1200: 'sizes', soda: 'soda', logo: 'end', kLid: 'planet', kBoot: 'planet', kGas: 'planet', kYear: 'planet'};
    statics = Object.keys(objs).map(k => ({k, m: objs[k], el: slot(k), rot: rot[k], sec: home[k] || 'family'}));
    juices = HALA.flavors.map(f => { const j = holder(Models.juice(() => LABELS[f.img])); j.p.visible = false; j.ready = t => { S.r.initTexture(t); S.r.compile(j.p, S.cam, S.scene); sig = ''; }; return j; });
    Swarm.init(S);
    // تحضير كل الشيدرات والخامات قبل العرض حتى ما يقطّع أول سكرول
    main.pose(.45, .45, .5); S.r.compile(S.scene, S.cam); S.r.render(S.scene, S.cam); main.pose(0, 0, 0); S.r.clear();
  }

  /* ---------- محطات السكرول ---------- */
  const sec = {}, keys = [
    {n: 'colors', rot: [.08, 0, 0],     slot: 'colors', floor: 1},
    {n: 'parts',  rot: [.1, -.44, 0],   slot: 'parts'},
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
    const ps = $('.planet-scroll').getBoundingClientRect(); planetEnd = ps.bottom + y - vh; measureKeep();
    sig = '';
  }
  /* ---------- جولة مثبّتة: السكرول يمشي بين n محطة ---------- */
  // السكرول يختار المحطة، والحركة تكمل لوحدها. فما توقف بالنص أبداً، والسكرول السريع يقفز مباشرة للمحطة الأخيرة
  function tour(id, n, dur){
    const o = {i: 0, a: 0, b: 0, f: 0, dir: 1, t: 1, base: 0, turn: 0}, pad = () => vh * .12, span = () => Math.max(1, sec[id].bot - vh - sec[id].top - pad() * 2);
    const at = y => clamp((y - sec[id].top - pad()) / span()) * (n - 1);
    o.go = i => { i = Math.max(0, Math.min(n - 1, i)); const y = sec[id].top + pad() + i / (n - 1) * span(); if (lenis) lenis.scrollTo(y, {immediate: true, force: true}); else scrollTo(0, y); };
    o.snap = y => { o.i = o.a = o.b = Math.round(at(y)); o.f = 0; o.t = 1; };
    o.update = (y, dt) => {
      if (o.t >= 1){ const T = at(y); if (Math.abs(T - o.i) < .6) return; o.a = o.i; o.b = Math.round(T); if (o.a === o.b) return; o.dir = Math.sign(o.b - o.a); o.t = 0; }
      o.t = Math.min(1, o.t + dt / dur); o.f = smooth(o.t); o.turn = o.base + o.dir * o.f;
      if (o.t === 1){ o.base = o.turn = o.base + o.dir; o.i = o.a = o.b; o.f = 0; }
    };
    return o;
  }
  const colT = tour('colors', HALA.colors.length, .6), juT = tour('juice', HALA.flavors.length, .8);

  function goStep(i, dir, now){
    step = i; const id = stops[i].id;
    if (id === 'colors'){ cA.i = cB.i = -1; colT.snap(scrollY); showPick(HALA.colors[colT.a]); layersC(); }
    if (id === 'juice'){ juT.snap(scrollY); layersJ(); }
    if (kit.own !== picked.id) family(picked.id, true);
    if (id === 'sizes' && S) [['s500', 0], ['s1200', 1]].forEach(([k, n]) => objs[k].to(byId[HALA.kits[kit.fam][n]].bottle, true));
    const own = byId[bodyId()].bottle, [bg, bottle] = {hero: [byId.laser.bg, byId.laser.bottle], vision: ['#0d534d'], colors: [picked.bg, picked.bottle], parts: [tintOf(bodyId()), own], sizes: [blue(), own],
      soda: [flavor.bg], juice: [HALA.flavors[juT.i].bg], family: ['#f3efe9'], planet: [planetState().boom > .3 ? CLEAN : PLASTIC, byId.laser.bottle], end: ['#5fb63a']}[id];
    bodyHex = bottle || bodyHex; setWorld(bg, dir, now); if (bottle) dyeMain(bottle, now);
  }

  /* ---------- الألوان ---------- */
  const cA = {i: -1, back: $('#cBackA'), front: $('#cFrontA')}, cB = {i: -1, back: $('#cBackB'), front: $('#cFrontB')}, colorsEl = $('#colors'), sized = {};
  function dress(l, i){ if (l.i === i) return; l.i = i; const c = HALA.colors[i], w = l.back.firstElementChild; paint(l.back, c.bg); paint(l.front, c.bg); layWord(w, c.name, 'c' + i, zoneC); l.box = boxOf(w); if (!l.head) l.head = boxOf(l.front.firstElementChild); }
  function show(l, k, clip){ const el = l[k].firstElementChild, on = clip !== false; if (l[k + 'v'] !== on){ l[k + 'v'] = on; el.style.visibility = on ? 'visible' : 'hidden'; } if (on && l[k + 'c'] !== clip){ l[k + 'c'] = clip; el.style.clipPath = clip; } }
  const boxOf = el => { const p = 60; return [el.offsetLeft - p, el.offsetTop - p, el.offsetLeft + el.offsetWidth + p, el.offsetTop + el.offsetHeight + p]; };
  function layersC(){
    const {a, b, f, dir} = colT, mid = f > 0; dress(cA, a); if (mid) dress(cB, b); const full = 'none';
    if (!mid){ show(cA, 'back', full); show(cB, 'back', false); show(cA, 'front', full); show(cB, 'front', false); }
    else { show(cA, 'back', Water.clip(cA.box).old); show(cB, 'back', Water.clip(cB.box).neu); const t = Water.clip(cA.head); show(cA, 'front', t.old); show(cB, 'front', t.neu); }
    paint(colorsEl, HALA.colors[f > (dir > 0 ? .3 : .68) ? b : a].bg);
  }
  function showPick(c){
    if (picked === c && rack.dataset.on) return; picked = c; rack.dataset.on = 1; $('#colorName').textContent = c.name;
    [...rack.children].forEach(b => { const on = b.dataset.id === c.id; b.setAttribute('aria-pressed', on); if (on && rack.scrollWidth > rack.clientWidth + 4) rack.scrollBy({left: b.getBoundingClientRect().left + b.offsetWidth / 2 - innerWidth / 2, behavior: 'smooth'}); });
  }
  function frameColors(y, dt){
    if (Water.busy) return; colT.update(y, dt); const {a, b, f, dir} = colT, A = HALA.colors[a], B = HALA.colors[b];
    if (!Water.scrub(A.bg, B.bg, f, 'rise', dir)) return;
    if (S) main.blend(A.bottle, f > 0 ? B.bottle : A.bottle); layersC(); showPick(f > .2 ? B : A);
    world = (f > (dir > 0 ? .86 : .1) ? B : A).bg; paint(topBar, world);
  }
  const rack = $('#rack'), floorEl = $('.floor');
  rack.innerHTML = HALA.colors.map((c, i) => `<button type="button" data-id="${c.id}" aria-pressed="false" aria-label="${c.name}" title="${c.name}"><i style="background-position:${i / (HALA.colors.length - 1) * 100}% 0"></i></button>`).join('');
  rack.addEventListener('click', e => { const b = e.target.closest('button'); if (b) colT.go([...rack.children].indexOf(b)); });
  rack.addEventListener('keydown', e => { const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (!d) return; e.preventDefault(); const n = Math.max(0, Math.min(16, HALA.colors.indexOf(picked) + d)); rack.children[n].focus({preventScroll: true}); colT.go(n); });

  /* ---------- مقاس الكلمات الكبيرة ---------- */
  function fitWord(el, room = .93, tall = .62){
    el.style.wordSpacing = el.textContent.includes(' ') ? '.75em' : ''; // حتى القنينة توقف بين الكلمتين
    const h = el.style.getPropertyValue('--h'); el.style.setProperty('--h', 100); el.style.fontSize = '200px';
    const w = el.offsetWidth; el.style.fontSize = Math.min(200 * root.clientWidth * room / w, innerHeight * tall) + 'px'; if (h) el.style.setProperty('--h', h);
  }

  // القنينة يسار والاسم يمين، فما وحدة تغطي الثانية. الكشيدة تمد كل اسم لعرض العمود كله، والاسم من كلمتين ينزل سطرين
  const probe = document.body.appendChild(Object.assign(document.createElement('p'), {className: 'giant', ariaHidden: 'true'})); probe.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;font-size:200px;contain:layout';
  const wide1 = (w, h) => { probe.style.setProperty('--h', h); probe.textContent = w; return probe.getBoundingClientRect().width / 200; };
  // شكد تطلع نقاط وذيول الكلمة فوق وتحت سطرها، حتى ما ينقص منها شي
  const pen = document.createElement('canvas').getContext('2d');
  function spill(rows){
    pen.font = '700 200px "Readex Pro"'; const m = rows.map(w => pen.measureText(w)), {fontBoundingBoxAscent: A, fontBoundingBoxDescent: D} = m[0], base = (216 - A - D) / 2 + A;
    return [Math.max(0, m[0].actualBoundingBoxAscent - base) / 200 + .02, Math.max(0, m[m.length - 1].actualBoundingBoxDescent - (216 - base)) / 200 + .02];
  }
  function sizeWord(txt, key, zone){
    if (sized[key]) return sized[key];
    const zk = key[0] + 'zone', [a, z] = sized[zk] || (sized[zk] = zone()), W = root.clientWidth * (wide.matches ? .55 : .51) - gut(), rows = txt.split(' ').map(w => [wide1(w, 0), wide1(w, 100)]), [up, dn] = spill(txt.split(' '));
    const size = Math.min((z - a) / (rows.length * 1.08 + up + dn), W * .56, ...rows.map(([lo, hi]) => W / (lo + (hi - lo) * .12)));
    return sized[key] = {size, a, H: z - a, top: (a + z) / 2 - (rows.length * .54 + (dn - up) / 2) * size, h: rows.map(([lo, hi]) => clamp((W / size - lo) / (hi - lo)) * 100)};
  }
  const gut = () => parseFloat(getComputedStyle($('.color-buy')).paddingRight) || parseFloat(getComputedStyle($('.color-buy')).marginRight);
  function layWord(el, txt, key, zone){
    const q = sizeWord(txt, key, zone); el.replaceChildren(...txt.split(' ').map((w, i) => { const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--h', q.h[i].toFixed(1)); return s; }));
    el.style.fontSize = q.size + 'px'; el.style.top = q.top - (key[0] === 'j' ? q.a : 0) + 'px'; return q;
  }
  // كل الكلمات تنقاس بوقت الفراغ، حتى أول مرور بالألوان ما يتقطع
  let warmId = 0;
  function warm(){
    const all = [...HALA.colors.map((c, i) => [c.name, 'c' + i, zoneC]), ...HALA.flavors.map((c, i) => [c.name, 'j' + i, zoneJ])], id = ++warmId, idle = window.requestIdleCallback || (f => setTimeout(f, 30));
    const next = () => { if (id !== warmId || !all.length) return; sizeWord(...all.shift()); idle(next); }; idle(next);
  }
  const inPin = (el, side) => el.getBoundingClientRect()[side] - el.closest('.pin').getBoundingClientRect().top;
  const zoneC = () => [inPin($('#colorsTitle'), 'bottom') + 14, inPin($('.color-buy'), 'top') - 22];
  const zoneJ = () => [inPin($('.juice-head'), 'bottom') + 12, inPin($('.juice-facts'), 'top') - 18];

  /* ---------- عصاري ---------- */
  const jA = $('#jA'), jB = $('#jB'), juiceEl = $('#juice'), jd = {x: 0};
  const jBox = $('#jBox');
  function layersJ(){
    const {a, b, f, dir} = juT;
    [[jA, a, -f], [jB, b, 1 - f]].forEach(([el, i, y], k) => {
      const on = k === 0 || f > 0; el.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      if (el._i !== i){ el._i = i; const g = HALA.flavors[i]; paint(el, g.bg); const q = layWord(el, g.name, 'j' + i, zoneJ); jBox.style.top = q.a + 'px'; jBox.style.height = q.H + 'px'; el._H = q.H; } el.style.transform = `translate3d(0,${y * dir * el._H * 1.1}px,0)`; });
    const c = HALA.flavors[f > .4 ? b : a]; paint(juiceEl, c.bg); if ($('#juiceName').textContent !== c.name){ $('#juiceName').textContent = c.name; $('#juicePct').textContent = c.pct + '%'; }
  }
  function frameJuice(y, dt){
    if (Water.busy) return; juT.update(y, dt); const {a, b, f, dir} = juT, A = HALA.flavors[a], B = HALA.flavors[b];
    if (!Water.scrub(A.bg, B.bg, f, 'burst', dir, {ring: B.word, x: .23, y: .5})) return; layersJ(); world = f > .62 ? B.bg : A.bg; paint(topBar, world); paint(famEl, world);
  }
  // العبوات على دولاب مركزه يسار الشاشة: القديمة تطلع والجديدة تجي من جوّه، بدون ما تمر فوق الكلام
  function wheel3D(y, t){
    const o = $('.juice-ui').getBoundingClientRect(), big = wide.matches, [za, zz] = sized.jzone || (sized.jzone = zoneJ()), bh = Math.min(big ? vh * .74 : zz - za, S.W * (big ? .36 : .4) / .375), R = vh * 1.05, cy = big ? vh * .53 : (za + zz) / 2, enter = 1 - smooth(clamp(1 - (sec.juice.top - y) / vh)), {a, b, f, dir} = juT; let id = '';
    juices.forEach((j, i) => {
      const d = i === a ? -dir * f : i === b ? dir * (1 - f) : null; j.p.visible = d !== null; if (d === null) return;
      const r = (d * 95 + enter * 60) * Math.PI / 180;
      put(j, {left: o.left + S.W * .23 - R * (1 - Math.cos(r)) - bh / 2, top: o.top + cy + R * Math.sin(r) - bh / 2, width: bh, height: bh}); j.p.rotation.z = -r - jd.x * .012;
      j.turn.rotation.set(.07 + mouse.sy * .06, Math.max(-.75, Math.min(.75, Math.sin(t * .9) * .16 + d * 1.4 + mouse.sx * .3 + jd.x * .02)), 0); id += r.toFixed(3) + j.turn.rotation.y.toFixed(3) + j.p.position.y.toFixed(3) + jd.x.toFixed(2);
    }); return id;
  }

  /* ---------- الأكواب: لوح لوح ---------- */
  // شبكة تتشكّل: كل منتج جديد ياخذ المكان الكبير والباقي يصطف جنبه، وبالأخير كلهن بشبكة وحدة. [يسار، فوق، عرض، ارتفاع] بالمية
  const GRID = {
    wide: [[[0,0,100,100]], [[62,0,38,100],[0,0,62,100]], [[60,0,40,50],[60,50,40,50],[0,0,60,100]], [[56,0,44,50],[78,50,22,50],[56,50,22,50],[0,0,56,100]], [[70,0,30,100],[31,0,39,50],[0,0,31,100],[31,50,39,50]]],
    tall: [[[0,0,100,100]], [[0,62,100,38],[0,0,100,62]], [[50,62,50,38],[0,62,50,38],[0,0,100,62]], [[50,50,50,25],[50,75,50,25],[0,50,50,50],[0,0,100,50]], [[50,0,50,50],[0,0,50,50],[50,50,50,50],[0,50,50,50]]]
  };
  const panels = $$('.panel'), panelBox = $('.panels'), fam = panels.map((_, i) => ({ap: i ? 0 : 1, act: 0, r: null}));
  function frameFamily(y, dt){
    const p = clamp((y - sec.family.top) / Math.max(1, sec.family.bot - vh - sec.family.top)), now = p > .8 ? 4 : Math.floor(p / .8 * 4), k = 1 - Math.exp(-dt * 7.5), G = GRID[wide.matches ? 'wide' : 'tall']; let id = '';
    panels.forEach((el, i) => {
      const w = fam[i], go = (o, n, to, e) => { o[n] += (to - o[n]) * k; if (Math.abs(to - o[n]) < e) o[n] = to; }, on = i <= now, home = G[Math.max(now, i)][i], to = on ? home : wide.matches ? [home[0] - 104, home[1], home[2], home[3]] : [home[0], home[1] + 104, home[2], home[3]];
      go(w, 'ap', on ? 1 : 0, .002); go(w, 'act', i === now ? 1 : 0, .002); w.r = w.r || to.slice(); for (let j = 0; j < 4; j++) go(w.r, j, to[j], .03);
      const g = w.r.map(v => v.toFixed(2)).join() + w.act.toFixed(3) + (now === 4); if (el._g !== g){ el._g = g; el.style.left = w.r[0] + '%'; el.style.top = w.r[1] + '%'; el.style.width = w.r[2] + '%'; el.style.height = w.r[3] + '%'; el.style.setProperty('--a', w.act.toFixed(3)); el.style.setProperty('--t', now === 4 ? 1 : w.act.toFixed(3)); } id += g; });
    panelBox._f = now === 4; return id;
  }

  /* ---------- البيئة: قناني النص لتر مقابل 750 مل بكل تعبئة، على 365 يوم ---------- */
  const perYear = n => Math.round(n * 750 / 500 * 365), times = ['', 'مرة وحدة', 'مرتين', 'ثلاث مرات', 'أربع مرات']; let refills = 2, planetSig = '', planetEnd = 1;
  // الكومة تتبع السكرول، وبعدها قنينة هلا تنزل والانفجار يكمل لوحده
  const pl = {pile: 0, go: 0, clean: false};
  function planetTick(y, dt, near){
    const p = clamp((y - sec.planet.top) / Math.max(1, planetEnd - sec.planet.top)), pre = clamp((y - sec.planet.top + vh * .35) / (vh * .35)), clean = p > (pl.clean ? .56 : .62), T = clean ? 1 : Math.min(1, pre * .12 + p / .5 * .88);
    // برّه القسم، أو وصل للخانات بسكرول سريع: تكمل الحركة فوراً حتى ما تطير القناني فوق الكلام
    if (!near || y > planetEnd + vh * .2){ gsap.killTweensOf(pl); pl.clean = clean; pl.go = +clean; pl.pile = T; return; }
    pl.pile += (T - pl.pile) * (1 - Math.exp(-dt * 9)); if (Math.abs(T - pl.pile) < .004) pl.pile = T;
    if (clean !== pl.clean){ pl.clean = clean; gsap.killTweensOf(pl); gsap.to(pl, {go: +clean, duration: clean ? 1.7 : 1.1, ease: 'none'}); }
  }
  const planetState = () => ({pile: pl.pile, dive: clamp(pl.go / .36), boom: smooth(clamp((pl.go - .33) / .67))});
  function framePlanet(o){
    const n = Swarm.count, clean = o.boom > .3, landed = clean ? 1 : Math.round(n * clamp((o.pile - .22) / .78)), key = landed + '|' + clean + refills; if (key === planetSig) return; planetSig = key;
    $('#planetNum').textContent = landed.toLocaleString('en-US'); $('#planetTxt').textContent = clean ? 'قنينة هلا' : 'قنينة بلاستك بالسنة';
    $('#planetSub').textContent = clean ? `تعبّيها ${times[refills]} باليوم، وتكفّي بدال ${n.toLocaleString('en-US')}\u00a0قنينة.` : `إذا تشرب ${(refills * .75).toLocaleString('en-US')}\u00a0لتر باليوم من قناني نص لتر.`;
  }
  const planetPin = $('.planet .pin');
  const layPlanet = () => Swarm.layout(S ? S.W : innerWidth, vh, Math.max(inPin($('.planet-copy'), 'bottom'), inPin($('.planet-ask'), 'bottom')) + (wide.matches ? 34 : 18));
  $('#refills').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('#refills button').forEach(x => x.setAttribute('aria-pressed', x === b)); refills = +b.textContent; Swarm.set(perYear(refills)); planetSig = ''; });

  /* ---------- شبكة حية: الخانات تتركب، وبعدها كل خانة تاخذ دورها وتكبر والباقي ينزاحن إلها ---------- */
  // القيم الثلاثة: بالكمبيوتر [عرض الغاز، ارتفاع الغطاء، حصة الضمان]، وبالموبايل [ارتفاع الصف الأول، الثاني، حصة الضمان]
  const LAY = {
    wide: {start: [4, 90, 50], rest: [32, 50, 53], kLid: [27, 59, 50], kGas: [43, 50, 50], kBoot: [27, 41, 41], kYear: [27, 41, 59]},
    tall: {start: [33.4, 33.3, 50], rest: [33.4, 33.3, 50], kLid: [38, 30, 50], kGas: [30, 38, 50], kBoot: [30, 30, 50], kYear: [30, 30, 50]}
  };
  const keep = $('.keep'), tiles = Object.fromEntries($$('.keep li').map(el => [el.firstElementChild.dataset.slot, {el, txt: el.lastElementChild, in: 0, go: false, act: 1, n: 0}]));
  const TURN = ['kLid', 'kGas', 'kBoot', 'kYear'], TONES = {kLid: ['sunflower', 'flamingo', 'rose'], kBoot: ['laser', 'pine', 'sunflower']};
  const kg = {x: null, v: [0, 0, 0], on: 'rest', hold: null, wait: 0, mode: ''};
  function measureKeep(){
    const mode = wide.matches ? 'wide' : 'tall', all = Object.values(LAY[mode]).slice(1), cs = getComputedStyle(keep), W = keep.clientWidth - 2 * parseFloat(cs.paddingLeft), gap = parseFloat(cs.columnGap);
    if (kg.mode !== mode){ kg.mode = mode; kg.x = LAY[mode][tiles.kLid.go ? 'rest' : 'start'].slice(); kg.v = [0, 0, 0]; kg.on = 'rest'; }
    // عرض الكلام ثابت على أصغر حجم للخانة، حتى ما تتكسر أسطره وهي تكبر وتصغر
    const least = f => Math.min(...all.map(f)) / 100, big = mode === 'wide', part = big ? {kLid: least(l => 100 - l[0]), kGas: least(l => l[0]), kYear: least(l => (100 - l[0]) * l[2] / 100), kBoot: least(l => (100 - l[0]) * (100 - l[2]) / 100)} : {kLid: 1, kGas: 1, kYear: .5, kBoot: .5}, share = {kLid: big ? .5 : .57, kGas: big ? 1 : .54, kYear: big ? .67 : 1, kBoot: 1};
    for (const k in tiles){ const o = tiles[k], pad = parseFloat(getComputedStyle(o.el).paddingLeft); o.el.style.setProperty('--tw', Math.floor((part[k] * W - gap - pad * 2) * share[k]) + 'px'); }
    for (const k in tiles) tiles[k].el.style.setProperty('--th', tiles[k].txt.offsetHeight + 'px');
    layKeep();
  }
  function layKeep(){
    const [a, b, c] = kg.x, f = v => `minmax(0,${Math.max(.01, v).toFixed(2)}fr)`, big = kg.mode === 'wide', key = kg.x.map(v => v.toFixed(2)).join(); if (kg.key === kg.mode + key) return; kg.key = kg.mode + key;
    keep.style.gridTemplateColumns = big ? f((100 - a) * c / 100) + f((100 - a) * (100 - c) / 100) + f(a) : f(c) + f(100 - c); keep.style.gridTemplateRows = big ? f(b) + f(100 - b) : f(a) + f(b) + f(100 - a - b);
  }
  function feature(k){ const o = tiles[k]; kg.on = k; kg.wait = 0; if (o.act >= 1){ o.act = 0; o.n++; } }
  function keepTick(dt){
    const r = keep.getBoundingClientRect(), big = kg.mode === 'wide', live = r.top < vh * .62 && r.bottom > vh * .45;
    TURN.forEach((k, i) => { const o = tiles[k]; if (!o.go && (big ? r.top < vh * .72 : o.el.getBoundingClientRect().top < vh * .86)){ o.go = true; o.late = big ? [0, .3, .5, .68][i] : k === 'kBoot' ? .14 : 0; }
      if (o.go && o.in < 1){ if (o.late > 0) o.late -= dt; else { o.in = Math.min(1, o.in + dt / .95); const e = 1 - (1 - o.in) ** 4; o.el.style.setProperty('--e', e.toFixed(4)); } }
      if (o.act < 1) o.act = Math.min(1, o.act + dt / 1.7); });
    if (tiles.kLid.go){
      kg.wait += dt;
      if (kg.hold) kg.wait = 0;
      else if (big){ if (live && kg.wait > (kg.on === 'rest' ? 1.9 : 3.6)) feature(TURN[(TURN.indexOf(kg.on) + 1) % 4]); }
      else if (live){ // بالموبايل: الخانة اللي بنص الشاشة هي اللي عليها الدور
        const mid = k => { const q = tiles[k].el.getBoundingClientRect(); return Math.abs(q.top + q.height / 2 - vh / 2); }, near = ['kLid', 'kGas', 'kBoot'].sort((a, b) => mid(a) - mid(b))[0], pair = kg.on === 'kBoot' || kg.on === 'kYear';
        if (near === 'kBoot' ? !pair : near !== kg.on){ if (tiles[near].in > .6 && kg.wait > .25) feature(near); } else if (kg.wait > 3.6) feature(kg.on === 'kBoot' ? 'kYear' : pair ? 'kBoot' : kg.on);
      }
      const to = LAY[kg.mode][kg.on];
      kg.x.forEach((x, i) => { kg.v[i] += ((to[i] - x) * 62 - kg.v[i] * 12.5) * dt; kg.x[i] = x + kg.v[i] * dt; if (Math.abs(to[i] - kg.x[i]) < .01 && Math.abs(kg.v[i]) < .05){ kg.x[i] = to[i]; kg.v[i] = 0; } }); layKeep();
    }
  }
  for (const k in tiles){
    tiles[k].el.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || tiles[k].in < 1) return; kg.hold = k; if (kg.on !== k) feature(k); });
    tiles[k].el.addEventListener('pointerleave', () => { if (kg.hold === k) kg.hold = null; });
    tiles[k].el.addEventListener('click', () => { if (tiles[k].in === 1) feature(k); });
  }
  // حركة كل قطعة وهي بدورها: الغطاء ينفتح وينشد بلون ثاني، الغاز يرج ويدور، القاعدة تنط وتنزل بلون ثاني، والقنينة تنهز وما تطيح
  const arc = (p, a, b) => p > a && p < b ? Math.sin((p - a) / (b - a) * Math.PI) : 0;
  function perform(s, q){
    const o = tiles[s.k], p = o.act, e = clamp((o.in - .3) / .7), m = s.m; let y = 0, z = 0, spinY = 0, tip = 0, sq = 1;
    if (s.k === 'kLid'){ y = arc(p, 0, .8) * .3; spinY = smooth(clamp(p / .85)) * TAU; tip = arc(p, 0, .8) * .22; }
    if (s.k === 'kGas'){ z = Math.sin(p * 30) * .11 * (1 - clamp(p / .55)); spinY = smooth(clamp((p - .3) / .7)) * TAU; }
    if (s.k === 'kBoot'){ y = arc(p, 0, .48) * .34 + arc(p, .48, .76) * .11 + arc(p, .76, .92) * .03; spinY = smooth(clamp(p / .48)) * Math.PI; sq = 1 - .16 * Math.exp(-(((p - .49) / .035) ** 2)) - .06 * Math.exp(-(((p - .77) / .03) ** 2)); }
    if (s.k === 'kYear') z = Math.sin(p * Math.PI * 5) * .2 * (1 - p) ** 1.6;
    if (m.tone){ const T = TONES[s.k], at = n => byId[T[((n % T.length) + T.length) % T.length]].bottle, f = clamp((p - .12) / .26), key = o.n + f.toFixed(3); if (o.tone !== key){ o.tone = key; o.n ? m.tone(at(o.n - 1), at(o.n), f) : m.tone(at(0), at(0), 0); } }
    const stand = s.k === 'kGas' || s.k === 'kYear'; put(m, q, .35 + .65 * back(e), stand ? 1 : 0); const k = m.p.scale.x;
    m.p.position.y += y * k + (stand ? (Math.cos(z) - 1) * m.h / 2 * k : -(1 - sq) * m.h / 2 * k); if (stand) m.p.position.x -= Math.sin(z) * m.h / 2 * k; m.p.scale.y = k * sq; m.p.rotation.z = z;
    m.turn.rotation.set(s.rot[0] + tip, s.rot[1] + spinY + (1 - smooth(e)) * -2.6 + mouse.sx * .16, 0); return z.toFixed(3) + sq.toFixed(3) + (o.tone || '');
  }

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
    const dt = Math.min(ms, 60) / 1000, y = scrollY, near = n => sec[n].top < y + vh * 1.1 && sec[n].bot > y - vh * .1;
    planetTick(y, dt, near('planet'));
    let i = 0; while (i < stops.length - 1 && stops[i + 1].y <= y) i++;
    if (i !== step) goStep(i, i > step ? 1 : -1, step < 0);
    const at = stops[step].id, po = planetState(); if (at === 'colors') frameColors(y, dt); else if (at === 'juice') frameJuice(y, dt);
    else if (at === 'planet' && !Water.busy){ Water.scrub(PLASTIC, CLEAN, po.boom, 'burst'); world = po.boom > .55 ? CLEAN : PLASTIC; paint(planetPin, world); paint(topBar, world); }
    levelTick(dt, at);
    Water.draw(dt);
    if (Math.abs(y - lastY) > 6){ bar.classList.toggle('away', y > lastY && y > vh * .4); bar.classList.toggle('solid', y > vh * .4); lastY = y; }
    partsAt(y, at, near('parts'));
    const famId = near('family') ? frameFamily(y, dt) : ''; if (near('planet')){ framePlanet(po); keepTick(dt); }
    if (!S) return;
    mouse.sx += (mouse.x - mouse.sx) * .07; mouse.sy += (mouse.y - mouse.sy) * .07;

    // صبغة القنينة تتبع خط الماي
    const ed = Water.edgeNow();
    if (ed){ busy = true; S.line.split.value.set(ed.up * S.ratio, ed.dir); S.line.wave.value.set(ed.amp, ed.t, S.ratio); }
    else if (sweep.on){ S.line.split.value.set(sweep.v * S.H * S.ratio, 1); S.line.wave.value.set(9, t, S.ratio); } else if (busy){ busy = false; if (at !== 'colors') main.settle(); }

    // القنينة الرئيسية: بالواجهة، وبعدها ألوان ثم أجزاء ثم أحجام، وتختم بقسم البيئة
    let a = keys[0], b = a, k = 0, enter = 0, id = '';
    const inHero = y < sec.hero.bot, inPlanet = y > sec.planet.top - vh, seen = inHero || (inPlanet && po.dive > 0 && near('planet')) || (y > sec.colors.top - vh && y < sec.sizes.bot + 60);
    if (inHero) a = b = heroKey; else if (inPlanet) a = b = planetKey;
    else { for (let j = 0; j < keys.length; j++) if (y >= keys[j].a){ a = b = keys[j]; k = 0; if (y > a.b && keys[j + 1]){ b = keys[j + 1]; k = clamp((y - a.b) / (b.a - a.b)); } }
      enter = 1 - smooth(clamp(1 - (sec.colors.top - y) / vh)); }
    const fo = Math.max(0, 1 - Math.max(enter * 2, a === b ? (a.n === 'colors' ? 0 : 1) : k * 5)).toFixed(2); if (floorEl._o !== fo) floorEl.style.opacity = floorEl._o = fo;
    main.p.visible = seen; main.cast.visible = inHero; S.scene.environmentRotation.y = mouse.sx * .3 + (inHero ? Math.sin(t * .5) * .22 : 0);
    const colTurn = colT.turn * Math.PI, faceTurn = Math.round(colTurn / TAU + .01) * TAU;
    if (seen){
      const ra = a.el.getBoundingClientRect(), e = smooth(k), r = a === b ? ra : mix(ra, b.el.getBoundingClientRect(), e), fl = lerp(a.floor || 0, b.floor || 0, e), out = inHero ? y / vh : 0;
      inHero || inPlanet ? main.pose(0, 0, 0) : main.pose(ps.l, ps.b, ps.c);
      put(main, r, intro.s * (1 - enter * .25), fl); if (inPlanet) main.p.position.y += (1 - po.dive ** 2) * S.VIEW * 1.15; main.p.position.y += intro.y + (fl ? 0 : Math.sin(t * 1.1) * .05 * (1 - fl));
      const q = n => lerp(a.rot[n], b.rot[n], e), sway = (a.n === 'colors' && a === b) || inHero ? Math.sin(t * .8) * .14 : 0, turned = inHero ? 0 : inPlanet ? po.dive * TAU + Math.sin(po.boom * Math.PI) * .5 : a.n === 'colors' ? lerp(colTurn, faceTurn, e) : faceTurn;
      main.turn.rotation.set(q(0) + mouse.sy * .06, q(1) + turned + spin.v + drag.x + sway + (b.n === 'sizes' ? bob(t, 1).r * e : 0) + mouse.sx * .16 + (a === b ? 0 : e * TAU) - enter * 3.4 + out * .9, 0);
      main.p.rotation.z = q(2) + Math.sin(k * Math.PI) * .22 * (b.n === 'colors' ? 1 : -1) + enter * .3;
      if (a.n === 'colors' && colT.f){ const hop = Math.sin(colT.f * Math.PI) * (1 - e); main.p.position.y += hop * .3; main.p.rotation.z += hop * -.09 * colT.dir; }
      if (b.n === 'sizes'){ const w = bob(t, 1); main.p.position.y += w.y * e; main.p.rotation.z += w.r * e; }
      id = main.p.position.x.toFixed(3) + main.p.position.y.toFixed(3) + main.p.scale.x.toFixed(3) + main.turn.rotation.y.toFixed(3) + main.turn.rotation.x.toFixed(3) + ps.l.toFixed(3) + ps.b.toFixed(3) + ps.c.toFixed(3);
    }
    for (const s of statics){
      s.m.p.visible = false; if (!near(s.sec)) continue;
      const q = s.el.getBoundingClientRect(); if (q.top > vh + 60 || q.bottom < -60 || q.width < 4 || q.height < 4) continue; s.m.p.visible = true;
      if (s.sec === 'family'){ const w = fam[panels.indexOf(s.el.parentNode)], h = matchMedia('(hover:hover)').matches && panelBox._f && s.el.parentNode.matches(':hover'); s.hv = (s.hv || 0) + ((h ? 1 : 0) - (s.hv || 0)) * .1;
        // مكان الموديل داخل اللوح يتحرك بنعومة حتى لو تبدّل ترتيب اللوح
        const pr = s.el.parentNode.getBoundingClientRect(), to = [(q.left - pr.left) / pr.width, (q.top - pr.top) / pr.height, q.width / pr.width, q.height / pr.height]; s.f = s.f ? s.f.map((v, i) => Math.abs(to[i] - v) < .001 ? to[i] : v + (to[i] - v) * (1 - Math.exp(-dt * 9))) : to;
        put(s.m, {left: pr.left + s.f[0] * pr.width, top: pr.top + s.f[1] * pr.height, width: s.f[2] * pr.width, height: s.f[3] * pr.height}, (.92 + .08 * Math.max(w.act, s.hv)) * (.4 + .6 * w.ap), 1); s.m.turn.rotation.set(s.rot[0], s.rot[1] + (1 - w.ap) * 4 + w.act * TAU + s.hv * .9 + mouse.sx * .22, 0); s.m.p.rotation.z = w.act * .05;
      } else if (s.sec === 'planet'){ if (tiles[s.k].in <= .3){ s.m.p.visible = false; continue; } id += perform(s, q);
      } else {
        const prog = clamp((vh - q.top) / (vh * (s.sec === 'sizes' ? .4 : .75))), left = 1 - smooth(prog), pop = s.k === 'logo' || s.k === 'soda' ? 1 : .55 + .45 * back(prog);
        put(s.m, q, (s.k === 'soda' ? .97 : 1) * pop, s.k === 'logo' ? 0 : 1);
        if (s.sec === 'sizes'){ const w = bob(t, s.k === 's500' ? 0 : 2); s.m.p.position.y += w.y; s.m.p.rotation.z = w.r; }
        if (s.k === 'logo'){ s.m.draw(clamp((vh * 1.02 - q.top) / (vh * .85))); s.m.turn.rotation.set(mouse.sy * .25, mouse.sx * .5 + Math.sin(t * .6) * .16 + left * .9, 0); }
        else s.m.turn.rotation.set(s.rot[0], s.rot[1] + left * 3 + mouse.sx * .22, 0);
      }
      if (s.m.tick){ s.m.tick(dt, t); id += t; }
      id += s.k + s.m.p.position.x.toFixed(3) + s.m.p.position.y.toFixed(3) + s.m.p.scale.x.toFixed(3) + s.m.turn.rotation.y.toFixed(3) + s.m.turn.rotation.x.toFixed(3);
    }
    if (near('juice')) id += wheel3D(y, t); else juices.forEach(j => j.p.visible = false);
    if (near('planet')) id += Swarm.draw(po.pile, po.boom, sec.planet.top > y ? sec.planet.top - y : Math.min(0, planetEnd - y)); else Swarm.hide();
    id += famId;
    // ما نرسم إلا إذا تغيّر شي
    if (ed || tinting || sweep.on) id += t;
    if (id === sig){ if (++still === 12 && S.rest(true)) S.r.render(S.scene, S.cam); return; }
    if (still >= 12) S.rest(false); else S.watch(ms);
    still = 0; sig = id; draws++; S.r.render(S.scene, S.cam);
  }

  /* ---------- تفكيك القنينة ---------- */
  // كل خطوة تشتغل لوحدها: الغطاء القديم يطير والجديد يركب، بعدها القاعدة، بعدها الجدار ينفتح، وآخرها الطلاء يتبدّل
  const calls = $$('.call'), ps = {l: 0, b: 0, c: 0, act: -2}, sweep = {on: false, v: 0}, rgb = h => gsap.utils.splitColor(h);
  // طقم القطع: كل الخيارات من عائلة لون وحدة، فأي شي يختاره الزبون يطلع متناسق
  const kit = {own: '', fam: 'flamingo', lid: '', boot: '', body: '', coat: '', free: false}, sw = $$('.sw');
  const bodyId = () => kit.free ? kit.body : ps.act === 3 && stops[step] && stops[step].id === 'parts' ? kit.coat : kit.body;
  const tints = {}, tintOf = id => tints[id] || (tints[id] = '#' + rgb(byId[id].bottle).map((v, i) => Math.round(lerp(v, [252, 247, 238][i], .74)).toString(16).padStart(2, '0')).join(''));
  function family(id, fresh){
    const k = HALA.kits[id]; kit.fam = kit.body = id; [kit.lid, kit.boot, kit.coat] = k; if (fresh){ kit.own = picked.id; kit.free = false; }
    sw.forEach(b => { b.innerHTML = k.map(c => `<button type="button" data-c="${c}" style="--c:${byId[c].bottle}" aria-label="${byId[c].name}" title="${byId[c].name}"></button>`).join(''); }); marks();
  }
  function marks(){ const now = {lid: kit.lid, boot: kit.boot, body: bodyId()}, key = Object.values(now) + kit.fam; if (marks.k === key) return; marks.k = key; sw.forEach(b => [...b.children].forEach(c => c.setAttribute('aria-pressed', c.dataset.c === now[b.dataset.part]))); }
  function dressKit(){ main.reset(); main.swap('lid', null, byId[kit.lid].bottle); main.swap('boot', null, byId[kit.boot].bottle); }
  // القطعة الحالية تطير والجديدة تركب مكانها
  function change(part, id, wait = 0){
    const key = part === 'lid' ? 'l' : 'b', old = kit[part]; if (old === id && ps[key] === 1) return; kit[part] = id;
    if (S){ main.swap(part, ps[key] > .5 ? byId[old].bottle : null, byId[id].bottle); gsap.killTweensOf(ps, key); ps[key] = 0; gsap.to(ps, {[key]: 1, duration: 1.05, delay: wait, ease: 'none'}); } marks();
  }
  sw.forEach(b => b.addEventListener('click', e => { const c = e.target.closest('button'); if (!c) return; if (b.dataset.part === 'body'){ kit.body = c.dataset.c; kit.free = true; marks(); } else change(b.dataset.part, c.dataset.c); }));
  $('#mixBtn').addEventListener('click', () => {
    const ids = Object.keys(HALA.kits).filter(i => i !== bodyId()), id = ids[Math.floor(Math.random() * ids.length)], [l, b] = [kit.lid, kit.boot]; family(id); kit.free = true; const [nl, nb] = [kit.lid, kit.boot]; kit.lid = l; kit.boot = b; change('lid', nl); change('boot', nb, .18);
    gsap.fromTo('#mixBtn', {rotate: -4}, {rotate: 0, duration: .7, ease: 'elastic.out(1.4,.35)', clearProps: 'transform'});
  });

  /* ---------- شكد تشرب: كلما تزيد الماي تغمق الزرقة، والشاشة كلها لون واحد ---------- */
  const litres = $('#litres'), BLUES = ['#e6f5fa', '#d3edf7', '#bde4f4', '#a5daf1', '#8dd0ee', '#74c5ea', '#5ab9e6'], blue = () => BLUES[Math.round((litres.value - 1) * 2)], lv = {v: 0}, countAr = n => n === 1 ? 'مرة وحدة' : n === 2 ? 'مرتين' : n + '\u00a0مرات';
  function levelTick(dt, at){ const to = at === 'sizes' ? 1 : 0; lv.v += (to - lv.v) * (1 - Math.exp(-dt * 3)); }
  const bob = (t, i) => ({y: Math.sin(t * 1.7 + i * 1.9) * .09 * lv.v, r: Math.sin(t * 1.3 + i * 2.3) * .035 * lv.v});
  function drink(){
    const L = +litres.value; litres.style.setProperty('--v', (L - 1) / 3); $('#litresOut').textContent = L === 1 ? 'لتر واحد' : L === 2 ? 'لترين' : L.toLocaleString('en-US') + '\u00a0لتر';
    $$('.times').forEach(el => { const s = countAr(Math.ceil(L * 1000 / el.dataset.ml)); if (el.textContent === s) return; el.textContent = s; gsap.fromTo(el, {y: -14, scale: 1.25}, {y: 0, scale: 1, duration: .6, ease: 'back.out(3)', clearProps: 'transform'}); });
  }
  let pour = null;
  litres.addEventListener('input', () => { drink(); if (pour) pour.kill(); pour = gsap.delayedCall(.09, () => { if (stops[step].id === 'sizes') setWorld(blue(), BLUES.indexOf(blue()) >= BLUES.indexOf(world) ? 1 : -1); }); });

  function partsAt(y, at, near){
    const k = keys[1], p = (y - k.a) / Math.max(1, k.b - k.a);
    if (!near){ if (ps.act !== -3){ ps.act = -3; gsap.killTweensOf([ps, sweep]); sweep.on = false; ps.c = 0; } ps.l = ps.b = p > .5 ? 1 : 0; return; }
    const act = p < .03 ? -1 : Math.min(3, Math.floor(p * 4));
    if (act !== ps.act){
      if (S && ps.l === 0) dressKit(); if (S && act < 0) main.reset();
      ps.act = act; calls.forEach((c, i) => c.classList.toggle('on', i === Math.max(0, act))); gsap.killTweensOf(ps);
      gsap.to(ps, {l: act >= 0 ? 1 : 0, duration: 1.25, ease: 'none'}); gsap.to(ps, {b: act >= 1 ? 1 : 0, duration: 1.15, ease: 'none'}); gsap.to(ps, {c: act === 2 ? 1 : 0, duration: .9, ease: 'power2.inOut'});
    }
    if (!S || at !== 'parts') return;
    marks(); const want = byId[bodyId()].bottle;
    if (want !== bodyHex){ bodyHex = want; setWorld(tintOf(bodyId()), 1); main.to(want); gsap.killTweensOf(sweep); sweep.on = true; gsap.fromTo(sweep, {v: 0}, {v: 1.02, duration: 1.1, ease: 'power1.inOut', onComplete(){ sweep.on = false; main.settle(); }}); }
  }
  calls.forEach((c, i) => $('button', c).addEventListener('click', () => { const k = keys[1], y = k.a + (i / 4 + .12) * (k.b - k.a); if (lenis) lenis.scrollTo(y, {immediate: true, force: true}); else scrollTo(0, y); }));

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

  let jx = null, jm = 0; const now = () => juT.b;
  $('#wheel').addEventListener('pointerdown', e => { jx = e.clientX; jm = 0; gsap.killTweensOf(jd); });
  addEventListener('pointermove', e => { if (jx === null) return; jm = e.clientX - jx; jd.x = jm / innerWidth * (wide.matches ? 44 : 60); }, {passive: true});
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, e => { if (jx === null) return; jx = null; gsap.to(jd, {x: 0, duration: .8, ease: 'power3.out'});
    if (Math.abs(jm) > 40) juT.go(now() + (jm < 0 ? 1 : -1)); else if (k === 'pointerup' && Math.abs(jm) < 8){ juT.go((now() + 1) % HALA.flavors.length); } }));
  $('#juicePrev').addEventListener('click', () => juT.go(now() - 1)); $('#juiceNext').addEventListener('click', () => juT.go(now() + 1));

  /* ---------- سكرول ناعم ---------- */
  gsap.ticker.lagSmoothing(200, 33);
  if (window.Lenis){ lenis = new Lenis({lerp: .22}); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const el = $(a.getAttribute('href')); if (!menu.hidden) toggleMenu(false); if (!el || !lenis) return; e.preventDefault(); history.replaceState(null, '', a.getAttribute('href')); const done = () => { el.setAttribute('tabindex', '-1'); el.focus({preventScroll: true}); };
    if (Math.abs(el.getBoundingClientRect().top) < vh * 1.6) return lenis.scrollTo(el, {duration: 1.2, onComplete: done});
    // قسم بعيد: ستارة هلا تغطي، ننتقل، وتنكشف
    const w = $('#wipe'); gsap.killTweensOf(w); gsap.timeline().set(w, {visibility: 'visible', clipPath: 'inset(100% 0 0% 0)'}).to(w, {clipPath: 'inset(0% 0 0% 0)', duration: .45, ease: 'power3.inOut'})
      .add(() => { lenis.scrollTo(el, {immediate: true, force: true}); ScrollTrigger.update(); done(); }).to(w, {clipPath: 'inset(0% 0 100% 0)', duration: .55, ease: 'power3.inOut', delay: .3}).set(w, {visibility: 'hidden'}); }));

  /* ---------- البداية ---------- */
  const heroWord = $('.hero-word'), endWord = $('#endTitle');
  function fitAll(){ fitWord(heroWord, .95, wide.matches ? .98 : .4); Object.keys(sized).forEach(k => delete sized[k]); cA.i = cB.i = jA._i = jB._i = -1; cA.head = cB.head = null; warm(); }
  function texts(){
    // الرؤية: الكلمات تضوي وحدة وحدة مع السكرول، وخط الشعار ينرسم وراها
    const vt = SplitText.create('#visionText', {type: 'words'}), vs = {trigger: '#vision', start: 'top 55%', end: 'bottom bottom', scrub: .5};
    gsap.fromTo(vt.words, {opacity: .16, y: 24}, {opacity: 1, y: 0, stagger: .1, ease: 'none', scrollTrigger: vs});
    gsap.fromTo('#visionLine', {drawSVG: '0%'}, {drawSVG: '100%', ease: 'none', scrollTrigger: {trigger: '#vision', start: 'top 80%', end: 'bottom bottom', scrub: .5}});
    gsap.from('.juice-facts dl>div', {y: 60, opacity: 0, stagger: .09, duration: .8, ease: 'back.out(1.5)', scrollTrigger: {trigger: '.juice-facts', start: 'top 98%'}});
    $$('.size-row strong').forEach(el => { const node = el.firstChild, to = +node.data, o = {v: 0}; gsap.to(o, {v: to, duration: 1.3, ease: 'power3.out', onUpdate(){ node.data = Math.round(o.v / 10) * 10; }, scrollTrigger: {trigger: el, start: 'top 95%'}}); });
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
    gsap.set([heroWord, endWord], {'--h': 100}); gsap.set('.panel-word', {'--h': 60}); family(picked.id, true); drink(); fitAll(); measure(); framePlanet(planetState()); layPlanet(); ScrollTrigger.addEventListener('refresh', measure);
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
