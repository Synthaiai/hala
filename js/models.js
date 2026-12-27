/* موديلات هلا ثلاثية الأبعاد، مبنية بالكود من صور المنتجات */
window.Models = (function(){
  const T = THREE, TAU = Math.PI * 2, V2 = T.Vector2;

  /* ---------- أدوات ---------- */
  // يحوّل مضلّع [x, y, نصف قطر التدوير] إلى نقاط ناعمة
  function profile(p){
    const out = [];
    p.forEach((a, i) => {
      const r = a[2] || 0, b = p[i - 1], c = p[i + 1];
      if (!r || !b || !c){ out.push(new V2(a[0], a[1])); return; }
      const v = new V2(a[0], a[1]), d1 = new V2(b[0], b[1]).sub(v), d2 = new V2(c[0], c[1]).sub(v);
      const l1 = Math.min(r, d1.length() * .49), l2 = Math.min(r, d2.length() * .49);
      const s = v.clone().add(d1.setLength(l1)), e = v.clone().add(d2.setLength(l2));
      for (let k = 0; k <= 8; k++){ const t = k / 8, u = 1 - t;
        out.push(new V2(u*u*s.x + 2*u*t*v.x + t*t*e.x, u*u*s.y + 2*u*t*v.y + t*t*e.y)); }
    });
    return out;
  }
  const lathe = (p, seg = 120, start = 0) => new T.LatheGeometry(profile(p), seg, start);
  function mesh(geo, mat, parent, x = 0, y = 0, z = 0){
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  }
  function canvasTex(w, h, fn, color){
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = 16; if (color) t.colorSpace = T.SRGBColorSpace; return t;
  }

  /* ---------- خامات ---------- */
  const grain = canvasTex(256, 256, (c, w, h) => {
    const d = c.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4){ const v = 118 + Math.random() * 26; d.data[i] = d.data[i+1] = d.data[i+2] = v; d.data[i+3] = 255; }
    c.putImageData(d, 0, 0);
  });
  grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(5, 5);
  const coat = c => new T.MeshPhysicalMaterial({color: c, roughness: .5, metalness: 0, clearcoat: .15, clearcoatRoughness: .5, bumpMap: grain, bumpScale: .25, dithering: true});
  const plastic = c => new T.MeshPhysicalMaterial({color: c, roughness: .56, clearcoat: .1, clearcoatRoughness: .6, dithering: true});
  const steel = new T.MeshPhysicalMaterial({color: '#d9dcdf', metalness: 1, roughness: .24, side: T.DoubleSide});
  const brushed = new T.MeshPhysicalMaterial({color: '#b9b7b5', metalness: 1, roughness: .36});

  const logoAlpha = canvasTex(2048, 1280, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.scale(2, 2); c.strokeStyle = '#fff'; c.lineWidth = 40; c.lineCap = 'round'; c.lineJoin = 'round';
    c.translate(28, -30); c.beginPath();
    HALA.logo.forEach((p, i) => i ? c.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]) : c.moveTo(p[0], p[1]));
    c.stroke();
  });
  const textAlpha = (txt, w, h, font) => canvasTex(w, h, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = font; c.textAlign = 'center'; c.textBaseline = 'middle';
    if ('letterSpacing' in c) c.letterSpacing = '6px'; c.fillText(txt, w / 2, h / 2 + 4);
  });
  const decal = (alpha, color, metal = 1) => new T.MeshPhysicalMaterial({color, metalness: metal * .55, roughness: .45, alphaMap: alpha, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
  // ملصق ملفوف على سطح أسطواني
  function wrap(parent, mat, r, w, h, y, phi = 0){
    const a = w / r, m = new T.Mesh(new T.CylinderGeometry(r, r, h, 32, 1, true, phi - a / 2, a), mat);
    m.position.y = y; m.renderOrder = 2; parent.add(m); return m;
  }

  // لون الشعار: أبيض على الغامق، وغامق من نفس الدرجة على الفاتح، حتى يبقى واضح
  function inkFor(col){
    const L = .2126 * col.r + .7152 * col.g + .0722 * col.b, h = {}; col.getHSL(h);
    return L < .4 ? new T.Color('#ffffff') : new T.Color().setHSL(h.h, Math.min(h.s, .75), .1);
  }
  // الشعار على الوجهين حتى يبين مهما دارت القنينة
  function mark(parent, mat, r, w, y){ wrap(parent, mat, r, w, w * .625, y); wrap(parent, mat, r, w, w * .625, y, Math.PI); }
  const markMat = col => { const m = decal(logoAlpha, inkFor(new T.Color(col)), 0); m.roughness = .5; return m; };

  // صبغة تتبدّل مع خط الماي نفسه: تحته اللون الجديد وفوقه القديم
  const line = {split: {value: new T.Vector2(0, 1)}, wave: {value: new T.Vector3(0, 0, 1)}};
  function dye(m, a, b, k = 1){
    m.color.set('#ffffff');
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, {dA: a, dB: b, dS: line.split, dW: line.wave, dK: {value: k}});
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 dA,dB,dW;uniform vec2 dS;uniform float dK;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat dx=gl_FragCoord.x/dW.z;float dl=dS.x-dW.z*dW.x*(sin(dx*.0052+dW.y*3.1)+.42*sin(dx*.0131-dW.y*4.3));diffuseColor.rgb*=mix(dA,dB,smoothstep(-1.5,1.5,(dl-gl_FragCoord.y)*dS.y))*dK;');
    };
    m.customProgramCacheKey = () => 'dye'; return m;
  }

  // زجاج وسوائل: لمعة على الحواف بلا كلفة الانكسار الحقيقي
  function glassy(color, core, rim, side = T.FrontSide){
    return new T.ShaderMaterial({transparent: true, depthWrite: false, side,
      uniforms: {c: {value: new T.Color(color)}, core: {value: core}, rim: {value: rim}, shine: {value: 1}},
      vertexShader: 'varying vec3 n,v;varying vec3 wn;void main(){vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvec4 p=modelViewMatrix*q;n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform vec3 c;uniform float core,rim,shine;varying vec3 n,v;void main(){vec3 N=normalize(n);float f=1.-abs(dot(N,normalize(v)));float e=pow(f,2.4);float s=smoothstep(.06,.0,abs(N.x+.62))*.75+smoothstep(.03,.0,abs(N.x-.7))*.5;s*=shine*smoothstep(.9,.2,abs(N.y));float a=clamp(core+e*rim+s,0.,1.);vec3 col=mix(c,vec3(1.),clamp(s+e*.45*shine,0.,1.));gl_FragColor=vec4(col,a);\n#include <colorspace_fragment>\n}'});
  }

  const shadowTex = canvasTex(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(.35, 'rgba(0,0,0,.36)'); g.addColorStop(.7, 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  });
  function ground(parent, r, rz = r, z = 0){
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({map: shadowTex, transparent: true, depthWrite: false, opacity: .5, toneMapped: false}));
    m.rotation.x = -Math.PI / 2; m.scale.set(r * 1.3, rz * 1.3, 1); m.position.set(0, -.05, z); m.renderOrder = -1; parent.add(m); return m;
  }
  const shade = (hex, k) => new T.Color(hex).multiplyScalar(k);

  /* ---------- القنينة ---------- */
  function bottle(o = {}){
    const R = o.r || .68, H = o.h || 4.5, color = o.color || '#74d13f', g = new T.Group();
    const N = 144, CUT = 1.5, n = R * .92; // N شرائح حتى نفتح القنينة تدريجياً
    const A = {value: new T.Color(color)}, B = {value: new T.Color(color)}, iA = {value: inkFor(A.value)}, iB = {value: inkFor(A.value)};
    const mCoat = dye(coat(color), A, B), mLid = dye(plastic(color), A, B, .94), mBoot = dye(plastic(color), A, B, .95), mInk = dye(plastic(color), A, B, .8);
    mCoat.side = T.DoubleSide;

    // الجدار الخارجي + الوعاء الداخلي + مقاطعهم
    const outP = [[0,0],[R,0,.12],[R,H-.16,.2],[n,H,.05],[n-.05,H],[R-.06,H-.24,.18],[R-.06,.06,.1],[0,.06]];
    const Ri = R - .15;
    const inP = [[0,.17],[Ri,.17,.14],[Ri,H-.3,.16],[n-.07,H-.05,.05],[n-.07,H+.17,.02],[n-.11,H+.17],[n-.11,H-.05,.05],[Ri-.045,H-.32,.16],[Ri-.045,.215,.12],[0,.215]];
    const body = new T.Group(); g.add(body);
    const outer = mesh(lathe(outP, N, CUT), mCoat, body), inner = mesh(lathe(inP, N, CUT), steel, body);
    const per = (m) => m.geometry.index.count / N, po = per(outer), pi = per(inner);
    const face = (p) => new T.ShapeGeometry(new T.Shape(profile(p)));
    const fo = face(outP), fi = face(inP), mEdge = new T.MeshStandardMaterial({color: '#f4f6f7', metalness: .3, roughness: .35, side: T.DoubleSide});
    const faces = [-1, 1].map(s => { const f = new T.Group(); mesh(fo, mEdge, f); mesh(fi, mEdge, f); f.userData.s = s; f.visible = false; body.add(f); return f; });
    const cold = new T.Group(); cold.visible = false; body.add(cold);
    const lvl = H * .7, water = new T.Mesh(lathe([[0,.23],[Ri-.06,.23,.1],[Ri-.06,lvl,.02],[0,lvl]], 64), glassy('#58c7ff', .5, .4)); cold.add(water);
    const iceM = new T.MeshPhysicalMaterial({color: '#e9f8ff', roughness: .12, transparent: true, opacity: .82, clearcoat: 1});
    [[.1,.05,.18,.3],[-.2,-.12,.1,1.1],[.16,-.34,.05,2],[-.1,.2,-.12,.7],[-.08,-.5,.2,2.6]].forEach(q => {
      const s = R * .42, c = new T.Mesh(new T.RoundedBoxGeometry(s, s, s, 3, s * .16), iceM);
      c.position.set(q[0], lvl + q[1], q[2]); c.rotation.set(q[3], q[3] * 1.7, q[3] * .6); cold.add(c); });

    const mMark = dye(decal(logoAlpha, '#ffffff', 0), iA, iB); mMark.roughness = .5;
    mark(body, mMark, R + .004, R * 1.02, H * .73);

    // القاعدة
    const bh = Math.min(.92, H * .2);
    const boot = mesh(lathe([[0,-.035],[R+.025,-.035,.13],[R+.025,bh,.025],[R+.003,bh,.01],[R+.003,.05,.1],[0,.05]]), mBoot, g); mBoot.side = T.DoubleSide;

    // الغطاء
    const lid = new T.Group(); lid.position.y = H + .085; g.add(lid);
    const lr = R * .955, lh = .47;
    mesh(lathe([[0,.06],[lr-.06,.06],[lr-.05,0,.02],[lr,.02,.03],[lr,.085,.01],[lr-.022,.1,.01],[lr-.022,.125,.01],[lr,.14,.01],[lr,.33,.01],[lr-.022,.345,.01],[lr-.022,.37,.01],[lr,.385,.02],[lr,lh,.07],[.42*R/.68,lh+.04,.02],[.4*R/.68,lh+.02],[0,lh+.02]]), mLid, lid);
    wrap(lid, decal(textAlpha('HALA', 512, 128, '700 96px "Readex Pro",sans-serif'), '#000', 0), lr + .003, .72, .17, .235).material.opacity = .22;
    mesh(new T.CylinderGeometry(.2, .22, .26, 48), mInk, lid, 0, lh + .13);
    for (const y of [.1, .17]) { const t = mesh(new T.TorusGeometry(.212, .016, 10, 48), mInk, lid, 0, lh + y); t.rotation.x = Math.PI / 2; }

    // سدادة الشرب المضلّعة
    const cap = new T.Group(); cap.position.y = lh + .03; lid.add(cap);
    const gear = new T.Shape(), cr = .315 * R / .68;
    for (let i = 0; i <= 160; i++){ const a = i / 160 * TAU, r = cr - .018 * Math.pow(.5 + .5 * Math.cos(a * 12), 3); i ? gear.lineTo(Math.cos(a) * r, Math.sin(a) * r) : gear.moveTo(r, 0); }
    const cg = new T.ExtrudeGeometry(gear, {depth: .3, bevelEnabled: true, bevelThickness: .045, bevelSize: .04, bevelOffset: -.02, bevelSegments: 4, curveSegments: 8});
    cg.rotateX(-Math.PI / 2); mesh(cg, mLid, cap, 0, .045);

    // الحمّالة
    const strap = new T.Group(); strap.position.set(-lr * .62, lh + .06, 0); lid.add(strap);
    const L = .98 * R / .68, w = .29 * R / .68, t = .085, sh = new T.Shape(), ho = new T.Path();
    sh.absarc(-L + w, 0, w, Math.PI / 2, Math.PI * 1.5); sh.lineTo(.02, -w * .82); sh.absarc(.02, 0, w * .82, -Math.PI / 2, Math.PI / 2); sh.lineTo(-L + w, w);
    ho.absarc(-L + w, 0, w - t, Math.PI / 2, Math.PI * 1.5); ho.lineTo(-.26, -w * .82 + t); ho.lineTo(-.26, w * .82 - t); ho.lineTo(-L + w, w - t); sh.holes.push(ho);
    const sg = new T.ExtrudeGeometry(sh, {depth: .05, bevelEnabled: true, bevelThickness: .02, bevelSize: .018, bevelSegments: 4, curveSegments: 24});
    sg.rotateX(-Math.PI / 2); mesh(sg, mLid, strap); strap.rotation.z = -.24;

    // to(لون): يبدأ لون جديد. settle(): يثبّته لما يخلص الماي
    function to(hex, now){ settle(); B.value.set(hex); iB.value.copy(inkFor(B.value)); if (now) settle(); }
    function blend(a, b){ A.value.set(a); B.value.set(b); iA.value.copy(inkFor(A.value)); iB.value.copy(inkFor(B.value)); }
    function settle(){ A.value.copy(B.value); iA.value.copy(iB.value); }
    let was = -1;
    function open(e){ // 0 مغلقة، 1 مفكّكة ومفتوحة
      if (e === was) return; was = e;
      const lift = gsap.parseEase('power2.inOut')(Math.min(1, e * 1.25)), a = Math.max(0, (e - .25) / .75) * .82;
      lid.position.y = H + .085 + lift * .62; cap.position.y = lh + .03 + lift * .62; cap.rotation.y = lift * 5; boot.position.y = -lift * .85;
      strap.rotation.z = -.24 - lift * .2;
      const k = Math.round(a / TAU * N), on = k > 0;
      outer.geometry.setDrawRange(k * po, (N - 2 * k) * po); inner.geometry.setDrawRange(k * pi, (N - 2 * k) * pi);
      cold.visible = on;
      faces.forEach(f => { f.visible = on; f.rotation.y = CUT + f.userData.s * k / N * TAU - Math.PI / 2; });
    }
    const top = H + .085 + lh + .42;
    return {g, h: top, top, open, to, blend, settle, strap, H, R,
      anchors: {lid: () => [lid, -lr * .8, .22, lr * .55], wall: () => [body, Math.sin(CUT - .82) * (R - .04), H * .5, Math.cos(CUT - .82) * (R - .04)], coat: () => [body, Math.sin(2.4) * R, H * .42, Math.cos(2.4) * R], boot: () => [boot, -R * .75, .4, R * .6]}};
  }

  /* ---------- محبوب ---------- */
  function mahboob(c = '#12655d', lidC = '#1f8f8c'){
    const g = new T.Group(), R = .7, H = 3.1;
    mesh(lathe([[0,0],[R-.05,0,.16],[R,H*.5],[R+.02,H,.03],[R-.06,H]]), coat(c), g);
    mesh(lathe([[0,-.03],[R-.1,-.03,.05],[R-.08,.03],[0,.03]]), plastic(shade(c, .6)), g);
    const l = plastic(lidC);
    // حافة الغطاء ترتفع بنعومة من الجهتين مثل المنتج الأصلي
    const lg = lathe([[0,H-.02],[R+.03,H-.02,.02],[R+.045,H+.19,.05],[R-.02,H+.19,.03],[R-.08,H+.09,.04],[0,H+.09]], 160), P = lg.attributes.position;
    for (let i = 0; i < P.count; i++){ const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z), k = Math.min(1, Math.max(0, (P.getY(i) - H - .1) / .09)); if (r < R - .1) continue;
      const side = Math.min(1, Math.max(0, (Math.abs(x) / r - .55) / .35)); P.setY(i, P.getY(i) + .17 * k * side * side * (3 - 2 * side)); }
    lg.computeVertexNormals(); mesh(lg, l, g);
    mark(g, markMat(c), R + .022, .68, H * .72);
    ground(g, .95);
    return {g, h: H + .36};
  }

  /* ---------- ترمز ---------- */
  function thermos(c = '#ff7f68'){
    const g = new T.Group(), R = .62, H = 3.75, m = coat(c), p = plastic(shade(c, .95));
    mesh(lathe([[0,0],[R,0,.14],[R,H-.9,.5],[.5,H-.1,.35],[.47,H,.02],[.4,H]]), m, g);
    mesh(new T.TorusGeometry(R, .006, 8, 90), plastic(shade(c, .7)), g, 0, .42).rotation.x = Math.PI / 2;
    mesh(lathe([[0,H+.02],[.49,H+.02,.02],[.49,H+.6,.09],[.42,H+.66,.05],[0,H+.67]]), p, g);
    const loop = new T.CurvePath();
    const V = (x, y) => new T.Vector3(x, y, 0);
    loop.add(new T.CubicBezierCurve3(V(-.46, H+.42), V(-.72, H+.36), V(-.86, H-.05), V(-.76, H-.2)));
    loop.add(new T.CubicBezierCurve3(V(-.76, H-.2), V(-.64, H-.36), V(-.56, H-.02), V(-.47, H+.16)));
    mesh(new T.TubeGeometry(loop, 60, .055, 12), p, g);
    mark(g, markMat(c), R + .004, .6, H * .64);
    const side = wrap(g, decal(canvasTex(128, 512, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, 128, 512); x.translate(64, 256); x.rotate(-Math.PI / 2); x.fillStyle = '#fff'; x.font = '600 76px "Readex Pro",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Hala.eco', 0, 0); }), '#7a221c', .2), R + .004, .16, .64, .95);
    side.renderOrder = 3; ground(g, .9);
    return {g, h: H + .67};
  }

  /* ---------- كلاسك ---------- */
  function classic(){
    const g = new T.Group(), R = .56, H = 3.55;
    mesh(lathe([[0,0],[R,0,.09],[R,H-.75,.03],[R-.012,H-.74],[R-.012,H-.3,.42],[.27,H-.02,.2],[.27,H+.22,.02],[.2,H+.22]]), brushed, g);
    mesh(lathe([[0,H+.2],[.3,H+.2,.02],[.3,H+.56,.04],[0,H+.56]]), brushed, g);
    mark(g, markMat('#e8e8e8'), R + .004, .54, H * .64);
    ground(g, .84);
    return {g, h: H + .56};
  }

  /* ---------- مك ---------- */
  function mug(c = '#74d13f'){
    const g = new T.Group(), R = .74, H = 2.75;
    mesh(lathe([[0,0],[.42,0,.05],[R-.06,.18,.34],[R-.02,H*.5],[R,H,.03],[R-.06,H]]), coat(c), g);
    const p = plastic(shade(c, .9));
    mesh(lathe([[0,H],[R+.01,H,.015],[R+.01,H+.17,.04],[R-.07,H+.17,.02],[R-.1,H+.1,.02],[0,H+.1]]), p, g);
    mesh(new T.RoundedBoxGeometry(.46, .12, .62, 4, .05), p, g, 0, H + .14, .38);
    mark(g, markMat(c), R + .006, .7, H * .68);
    ground(g, .84);
    return {g, h: H + .2};
  }

  /* ---------- صانعة المياه الغازية ---------- */
  function soda(c = '#e6e4e0'){
    const g = new T.Group(), m = coat(c), grey = plastic('#b9bcc0');
    // قاعدة بيضوية ممدودة
    const s = new T.Shape(); s.absarc(0, .62, .86, 0, Math.PI); s.absarc(0, -.62, .86, Math.PI, TAU);
    const bg = new T.ExtrudeGeometry(s, {depth: .4, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 5, curveSegments: 48}); bg.rotateX(-Math.PI / 2);
    mesh(bg, m, g, 0, .05, 0);
    const text = new T.Mesh(new T.CylinderGeometry(.914, .914, .2, 32, 1, true, -.1, .9), decal(textAlpha('HALA ECO', 512, 110, '500 74px "Readex Pro",sans-serif'), '#7d8085', .4)); text.position.set(0, .27, .62); g.add(text);
    // العمود المضلّع
    const cg = new T.CylinderGeometry(.74, .74, 5.75, 288, 1), P = cg.attributes.position;
    for (let i = 0; i < P.count; i++){ const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z); if (r < .1) continue; const k = 1 - .032 * Math.pow(Math.abs(Math.sin(Math.atan2(z, x) * 24)), 6); P.setX(i, x * k); P.setZ(i, z * k); }
    cg.computeVertexNormals(); mesh(cg, m, g, 0, 3.35, -.66);
    mesh(new T.RoundedBoxGeometry(.98, 1.3, 1.1, 4, .06), m, g, 0, 5.5, 0);
    // الرأس والزر
    mesh(lathe([[0,0],[.74,0,.05],[.76,1.66,.05],[0,1.66]]), m, g, 0, 4.72, .62);
    const btn = mesh(lathe([[0,0],[.7,0],[.7,.2,.06],[0,.21]]), grey, g, 0, 6.34, .62);
    const lg = wrap(g, markMat(c), .765, .68, .425, 5.55, .4); lg.position.z = .62;
    // القنينة الزجاجية
    const b = new T.Group(); b.position.set(0, .82, .62); g.add(b);
    const gp = [[0,.1],[.56,.1,.14],[.575,3.02,.34],[.27,3.42,.12],[.27,3.95]];
    const water = new T.Mesh(lathe([[0,.13],[.53,.13,.12],[.545,2.55,.02],[0,2.55]], 72), glassy('#dff4ff', .3, .35)); water.renderOrder = 3; water.material.uniforms.shine.value = .25; b.add(water);
    const back = new T.Mesh(lathe(gp, 72), glassy('#ffffff', .02, .35, T.BackSide)); back.renderOrder = 2; b.add(back);
    const front = new T.Mesh(lathe(gp, 72), glassy('#ffffff', .05, .95)); front.renderOrder = 6; b.add(front);
    mesh(lathe([[0,0],[.6,0,.08],[.6,.6,.03],[.575,.6],[.575,.1],[0,.1]]), grey, b);
    mesh(new T.CylinderGeometry(.1, .055, 1.25, 24), grey, b, 0, 3.32, 0);
    // صينية التنقيط
    const tray = canvasTex(256, 256, (x) => { x.fillStyle = '#c3c6ca'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#6d7075'; for (let i = 0; i < 12; i++) { const yy = 24 + i * 19, hw = Math.sqrt(Math.max(0, 104 * 104 - (yy + 4 - 128) ** 2)); x.fillRect(128 - hw, yy, hw * 2, 8); } x.beginPath(); x.arc(128, 128, 24, 0, TAU); x.fillStyle = '#c3c6ca'; x.fill(); x.beginPath(); x.arc(128, 128, 14, 0, TAU); x.fillStyle = '#3e4044'; x.fill(); }, true);
    mesh(new T.CylinderGeometry(.68, .7, .05, 64), grey, g, 0, .52, .62);
    const top = mesh(new T.CircleGeometry(.66, 64), new T.MeshStandardMaterial({map: tray, roughness: .5}), g, 0, .55, .62); top.rotation.x = -Math.PI / 2;

    // الفقاعات
    const M = 170, bm = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), glassy('#ffffff', .35, .6), M); bm.renderOrder = 5; bm.frustumCulled = false; b.add(bm);
    const bub = Array.from({length: M}, () => ({a: Math.random() * TAU, r: Math.sqrt(Math.random()) * .46, y: Math.random(), v: .35 + Math.random() * .75, s: .012 + Math.random() * .03, w: Math.random() * 9})), D = new T.Object3D();
    const st = {fizz: .16};
    function tick(dt, t){
      const live = Math.min(M, st.fizz * M);
      for (let i = 0; i < M; i++){ const q = bub[i];
        q.y += dt * q.v * (.35 + st.fizz * 1.1); if (q.y > 1) { q.y = 0; q.a = Math.random() * TAU; }
        const s = i < live ? q.s * (.5 + q.y * .7) : 0, wob = Math.sin(t * 5 + q.w) * .02;
        D.position.set(Math.cos(q.a) * q.r + wob, .64 + q.y * 1.88, Math.sin(q.a) * q.r); D.scale.setScalar(s); D.updateMatrix(); bm.setMatrixAt(i, D.matrix); }
      bm.instanceMatrix.needsUpdate = true;
    }
    const push = () => { gsap.timeline().to(btn.position, {y: 6.22, duration: .14, ease: 'power2.in'}).to(btn.position, {y: 6.34, duration: .6, ease: 'elastic.out(1,.4)'}, '+=.35');
      gsap.killTweensOf(st); gsap.to(st, {fizz: 1, duration: .5, ease: 'power2.out'}); gsap.to(st, {fizz: .28, duration: 5, delay: 2.2, ease: 'power1.inOut'}); };
    ground(g, 1.1, 1.75);
    return {g, h: 6.55, tick, push, moving: () => gsap.isTweening(st) || gsap.isTweening(btn.position), tint: water.material.uniforms};
  }

  /* ---------- الشعار كأنبوب ---------- */
  function logo(){
    const g = new T.Group(), S = 1 / 100, path = new T.CurvePath(), P = HALA.logo, v = (x, y, z) => new T.Vector3((x - 482) * S, (354 - y) * S, z * S * 1.1);
    for (let i = 1; i < P.length; i++){ const a = P[i - 1], b = P[i], ax = i === 1 ? a[0] : a[4], ay = i === 1 ? a[1] : a[5], az = i === 1 ? a[2] : a[6], k = (b[6] - az) / 3;
      path.add(new T.CubicBezierCurve3(v(ax, ay, az), v(b[0], b[1], az + k), v(b[2], b[3], az + 2 * k), v(b[4], b[5], b[6]))); }
    const mat = new T.MeshPhysicalMaterial({color: '#ffffff', roughness: .22, clearcoat: 1, clearcoatRoughness: .12});
    const seg = 520, geo = new T.TubeGeometry(path, seg, .185, 24), tube = mesh(geo, mat, g), all = geo.index.count, per = all / seg;
    const a = mesh(new T.SphereGeometry(.185, 24, 16), mat, g), z = mesh(new T.SphereGeometry(.185, 24, 16), mat, g);
    a.position.copy(path.getPointAt(0));
    function draw(t){ const n = Math.max(1, Math.round(t * seg)); geo.setDrawRange(0, n * per); z.position.copy(path.getPointAt(Math.min(1, n / seg))); }
    draw(1);
    return {g, h: 4.7, w: 8.6, cy: 0, draw};
  }

  /* ---------- الاستوديو ---------- */
  const KEY = 1.15, ENV = .8;
  /* ---------- عبوة عصاري: جسم مخروط حقيقي ملفوف عليه الملصق الأصلي ---------- */
  let juiceGeo = null;
  function juice(src){
    const H = 4, R = .66, g = new T.Group();
    if (!juiceGeo){
      juiceGeo = lathe([[0,0],[R*.86,0,.13],[R*.985,.34,.3],[R*.985,H*.5,1],[R*1.005,H*.64,.5],[R*.86,H*.745,.35],[R*.77,H*.775,.05],[R*.76,H*.8,.03],[R*.745,H,.09],[0,H]], 96);
      const p = juiceGeo.attributes.position, u = juiceGeo.attributes.uv;
      for (let i = 0; i < p.count; i++) u.setXY(i, u.getX(i) * 2 + .5, p.getY(i) / H);
    }
    const m = new T.MeshPhysicalMaterial({color: '#ffffff', roughness: .42, clearcoat: .35, clearcoatRoughness: .3, dithering: true});
    const img = new Image(); img.onload = () => { const t = new T.CanvasTexture(img); t.colorSpace = T.SRGBColorSpace; t.wrapS = 1002 /* MirroredRepeat */; t.anisotropy = 16; t.needsUpdate = true; m.map = t; m.needsUpdate = true; if (api.ready) api.ready(t); };
    const api = {g, h: H, w: 1.5, load(){ if (!img.src) img.src = src(); }};
    mesh(juiceGeo, m, g); return api;
  }

  /* ---------- قنينة البلاستك: خفيفة لأن نرسم منها ألفين بأمر واحد ---------- */
  function pet(count){
    const P = [[0,0],[.3,0],[.34,.05],[.34,.5],[.31,.56],[.34,.62],[.34,1.15],[.27,1.42],[.13,1.62],[.12,1.72],[.16,1.72],[.16,1.92],[0,1.92]].map(q => new T.Vector2(q[0], q[1] - .96)), geo = new T.LatheGeometry(P, 10), pos = geo.attributes.position, c = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++){ const y = pos.getY(i) + .96, k = y > 1.7 ? [.12, .36, .85] : y > .55 && y < 1.16 ? [.45, .72, .95] : [.86, .95, 1]; c.set(k, i * 3); }
    geo.setAttribute('color', new pos.constructor(c, 3));
    const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({vertexColors: true, roughness: .16, metalness: .08}), count); m.frustumCulled = false; m.visible = false; return m;
  }

  function studio(canvas){
    const r = new T.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'high-performance'});
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 1, 100);
    const VIEW = 10; cam.position.z = VIEW / 2 / Math.tan(T.MathUtils.degToRad(10));
    // إضاءة استوديو تصوير: سوفت بوكس يمين ويسار وفوق
    const env = new T.Scene(), box = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(k, k, k), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    env.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({color: new T.Color(.42, .42, .44), side: T.BackSide})));
    box(3.4, 11, -8, 1, 4, 5.5); box(1.6, 10, 9, 0, 2, 5); box(10, 7, 0, 10, 2, 3.2); box(5, 5, 2, 2, 12, .9); box(14, 4, 0, -9, 3, .7);
    const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(env, .02).texture; scene.environmentIntensity = ENV; pm.dispose();
    const key = new T.DirectionalLight('#ffffff', KEY); key.position.set(-4, 7, 12);
    scene.add(key);
    // الدقة: أعلى من دقة الشاشة العادية لحواف أنعم، وتنزل درجة إذا الجهاز ما لحّق
    let W = 1, H = 1, ratio = 1, level = 0, sharp = false;
    const steps = () => { const d = devicePixelRatio || 1; return innerWidth < 821 ? [Math.min(d, 2), 1.5, 1.2, 1] : [Math.min(Math.max(d, 1.5), 2), 1.25, 1, .85]; };
    function size(){
      W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; ratio = steps()[sharp ? 0 : level];
      r.setPixelRatio(ratio); r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    }
    size();
    // إذا الجهاز ما لحّق أثناء الحركة تنزل الدقة درجة، وأول ما توقف الحركة ترجع كاملة
    // وإذا صار مرتاح ترجع درجة. الدرجة اللي ما لحّق عليها مرتين ما نرجع إلها
    let sum = 0, n = 0, good = 0; const failed = [0, 0, 0, 0];
    function watch(ms){ if (ms > 150) return; sum += ms; if (++n < 45) return; const avg = sum / n; sum = n = 0;
      if (avg > 22 && level < 3){ failed[level]++; level++; good = 0; size(); } else if (avg < 17.6 && level && failed[level - 1] < 2){ if (++good > 2){ good = 0; level--; size(); } } else good = 0; }
    function rest(on){ if (on === sharp || !level) return false; sharp = on; size(); return true; }
    return {r, scene, cam, size, watch, rest, line, VIEW, get W(){ return W; }, get H(){ return H; }, get ratio(){ return ratio; }};
  }
  return {bottle, juice, pet, mahboob, thermos, classic, mug, soda, logo, studio};
})();
