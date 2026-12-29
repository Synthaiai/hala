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
  // إحداثيات الخامة بطول السطح الحقيقي، حتى حبيبات الطلاء تكون بنفس الحجم بكل مكان
  function lathe(p, seg = 120, start = 0){
    const q = profile(p), g = new T.LatheGeometry(q, seg, start), u = g.attributes.uv, L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i - 1] + q[i].distanceTo(q[i - 1]));
    for (let i = 0; i < u.count; i++) u.setY(i, L[i % q.length] / 4.27); return g;
  }
  function mesh(geo, mat, parent, x = 0, y = 0, z = 0){
    if (mat.vertexColors && !geo.attributes.color) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  }
  function canvasTex(w, h, fn, color){
    const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.anisotropy = 16; if (color) t.colorSpace = T.SRGBColorSpace; return t;
  }

  /* ---------- خامات ---------- */
  // حبيبات طلاء البودرة: ضوضاء مغبّشة شوية حتى تبين من بعيد بدون ما ترجف
  const grain = canvasTex(512, 512, (c, w, h) => {
    const d = c.createImageData(w, h);
    for (let i = 0; i < d.data.length; i += 4){ const v = 70 + Math.random() * 116; d.data[i] = d.data[i+1] = d.data[i+2] = v; d.data[i+3] = 255; }
    c.putImageData(d, 0, 0); c.filter = 'blur(1px)'; c.drawImage(c.canvas, 0, 0);
  });
  grain.wrapS = grain.wrapT = T.RepeatWrapping; grain.repeat.set(4, 4);
  const coat = c => new T.MeshPhysicalMaterial({color: c, roughness: .46, metalness: 0, clearcoat: .22, clearcoatRoughness: .42, bumpMap: grain, bumpScale: .5, vertexColors: true, dithering: true});
  const plastic = c => new T.MeshPhysicalMaterial({color: c, roughness: .5, clearcoat: .12, clearcoatRoughness: .5, vertexColors: true, dithering: true});
  const rubber = c => new T.MeshPhysicalMaterial({color: c, roughness: .72, vertexColors: true, dithering: true});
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
    return L < .4 ? new T.Color('#ffffff') : new T.Color().setHSL(h.h, Math.min(h.s, .75), .055);
  }
  // الشعار على الوجهين حتى يبين مهما دارت القنينة
  function mark(parent, mat, r, w, y){ wrap(parent, mat, r, w, w * .625, y); wrap(parent, mat, r, w, w * .625, y, Math.PI); }
  const markMat = col => { const m = decal(logoAlpha, inkFor(new T.Color(col)), 0); m.roughness = .8; m.specularIntensity = .35; return m; };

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

  /* ---------- القنينة: منحوتة على مقاسات المنتج الأصلي ---------- */
  // مقطع مربّع بحواف ناعمة يمشي على مسار، للحمّالة
  function sweep(at, w, t, seg, closed){
    const sec = [], q = Math.min(w, t) * .46, N = 24;
    for (let i = 0; i < N; i++){ const a = i / N * TAU + .001, c = Math.cos(a), s = Math.sin(a); sec.push([Math.sign(c) * (w / 2 - q) + c * q, Math.sign(s) * (t / 2 - q) + s * q]); }
    const pos = [], idx = [], P = new T.Vector3(), Q = new T.Vector3(), up = new T.Vector3(), side = new T.Vector3();
    for (let i = 0; i <= seg; i++){ const u = i / seg, e = 1e-3; at(u, P, up); at(closed ? (u + e) % 1 : Math.min(1, u + e), Q, side); if (!closed && u + e > 1){ at(1 - e, Q, side); Q.sub(P).negate(); } else Q.sub(P);
      side.crossVectors(Q.normalize(), up).normalize(); up.crossVectors(side, Q).normalize();
      for (let k = 0; k <= N; k++){ const s = sec[k % N]; pos.push(P.x + side.x * s[0] + up.x * s[1], P.y + side.y * s[0] + up.y * s[1], P.z + side.z * s[0] + up.z * s[1]); } }
    for (let i = 0; i < seg; i++) for (let k = 0; k < N; k++){ const a = i * (N + 1) + k, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal, weld = (a, b) => { const x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); };
    for (let i = 0; i <= seg; i++) weld(i * (N + 1), i * (N + 1) + N); if (closed) for (let k = 0; k <= N; k++) weld(k, seg * (N + 1) + k);
    return g;
  }
  // يعدّل نصف القطر حسب الزاوية بعد الخراطة: للتضليع والأسنان
  function carve(geo, fn){
    const p = geo.attributes.position, seg = geo.parameters.segments, row = geo.parameters.points.length;
    for (let i = 0; i < p.count; i++){ const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-4) continue; const k = fn(r, p.getY(i), Math.atan2(x, z)) / r; p.setX(i, x * k); p.setZ(i, z * k); }
    geo.computeVertexNormals(); const n = geo.attributes.normal, e = seg * row;
    for (let i = 0; i < row; i++){ const x = n.getX(i) + n.getX(e + i), y = n.getY(i) + n.getY(e + i), z = n.getZ(i) + n.getZ(e + i), l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); n.setXYZ(e + i, x / l, y / l, z / l); }
    return geo;
  }
  // ظل التلامس: يغمّق الزوايا وملتقى القطع، وهذا اللي يخلي القطعة تبين حقيقية
  function shadeBy(geo, fn){
    const p = geo.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(Math.max(.12, Math.min(1, fn(p.getY(i), Math.hypot(p.getX(i), p.getZ(i)), p.getX(i)))), i * 3, i * 3 + 3);
    geo.setAttribute('color', new T.BufferAttribute(c, 3)); return geo;
  }
  const dip = (d, w) => Math.exp(-Math.max(0, d) / w), st = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // خريطة بروز كلمة HALA على الغطاء
  let halaMap = null;
  function embossed(){
    if (halaMap) return halaMap; const W = 1024, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true});
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = '600 176px "Readex Pro",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; if ('letterSpacing' in x) x.letterSpacing = '26px'; x.filter = 'blur(2.2px)'; x.fillText('HALA', W / 2 + 13, H / 2 + 8);
    const d = x.getImageData(0, 0, W, H), o = x.createImageData(W, H), h = (i, j) => d.data[(Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))) * 4] / 255;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++){ const gx = (h(i - 1, j) - h(i + 1, j)) * 3.2, gy = (h(i, j + 1) - h(i, j - 1)) * 3.2, l = Math.hypot(gx, gy, 1), k = (j * W + i) * 4; o.data[k] = (gx / l * .5 + .5) * 255; o.data[k+1] = (gy / l * .5 + .5) * 255; o.data[k+2] = (1 / l * .5 + .5) * 255; o.data[k+3] = 255; }
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; c2.getContext('2d').putImageData(o, 0, 0); halaMap = new T.CanvasTexture(c2); halaMap.anisotropy = 16; return halaMap;
  }

  function bottle(o = {}){
    const R = o.r || .68, H = o.h || 4.5, K = R / .68, color = o.color || '#74d13f', g = new T.Group();
    const N = 144, CUT = 1.5, n = R * .925; // N شرائح حتى نفتح القنينة تدريجياً
    const A = {value: new T.Color(color)}, B = {value: new T.Color(color)}, iA = {value: inkFor(A.value)}, iB = {value: inkFor(A.value)};
    const mCoat = dye(coat(color), A, B), over = {lid: null, boot: null}, LA = {value: A.value.clone()}, LB = {value: A.value.clone()}, BA = {value: A.value.clone()}, BB = {value: A.value.clone()}, mLid = dye(plastic(color), LA, LB, .95), mBoot = dye(rubber(color), BA, BB, .93), mName = dye(plastic(color), LA, LB, .95);
    // الغطاء والقاعدة بلون الجسم، إلا إذا الزبون ركّب عليهن لون ثاني
    function sync(){ [['lid', LA, LB], ['boot', BA, BB]].forEach(([k, a, b]) => { if (over[k]){ a.value.set(over[k]); b.value.set(over[k]); } else { a.value.copy(A.value); b.value.copy(B.value); } }); }
    mCoat.side = T.DoubleSide; mName.normalMap = embossed(); mName.normalScale = new V2(2.6, 2.6); mName.polygonOffset = true; mName.polygonOffsetFactor = -1;
    const bh = Math.min(.92, H * .2);

    // الجدار الخارجي + الوعاء الداخلي + مقاطعهم
    const outP = [[0,0],[R,0,.12],[R,bh-.2],[R,bh-.05],[R,bh],[R,bh+.03],[R,bh+.09],[R,bh+.2],[R,H*.5],[R,H-.32],[R,H-.17,.16],[n,H-.045,.05],[n,H],[n-.05,H],[n-.05,H-.08,.05],[R-.06,H-.24,.14],[R-.06,.06,.1],[0,.06]];
    const Ri = R - .15, rr = R * .955;
    const inP = [[0,.17],[Ri,.17,.14],[Ri,H-.36,.16],[n-.075,H-.1,.05],[n-.075,H+.006,.01],[rr,H+.006,.034],[rr,H+.1,.034],[n-.05,H+.105,.01],[n-.05,H+.2],[n-.11,H+.2],[n-.11,H-.1,.05],[Ri-.045,H-.38,.16],[Ri-.045,.215,.12],[0,.215]];
    const body = new T.Group(); g.add(body);
    const outer = mesh(shadeBy(lathe(outP, N, CUT), (y, r) => r < R - .055 ? .5 : (1 - .55 * dip(Math.abs(y - bh), .055)) * (1 - .55 * st(H - .13, H - .02, y))), mCoat, body), inner = mesh(lathe(inP, N, CUT), steel, body);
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
    const gasket = mesh(new T.TorusGeometry(n - .045, .034, 10, 64), new T.MeshStandardMaterial({color: '#101214', roughness: .7}), g, 0, H + .125); gasket.rotation.x = Math.PI / 2;

    const mMark = dye(decal(logoAlpha, '#ffffff', 0), iA, iB, 1.25); mMark.roughness = .8; mMark.specularIntensity = .35;
    mark(body, mMark, R + .004, R * 1.02, H * .73);

    // القاعدة: سيليكون بشفة ناعمة
    const boot = mesh(shadeBy(lathe([[0,-.035],[R-.02,-.035,.03],[R+.03,.03,.12],[R+.034,bh*.5],[R+.032,bh-.07],[R+.032,bh-.05,.006],[R+.045,bh-.042,.008],[R+.045,bh-.006,.012],[R+.03,bh+.004,.01],[R+.003,bh+.004,.01],[R+.003,.05,.1],[0,.05]], 144), (y, r) => (r < R + .006 ? .45 : 1) * (.5 + .5 * st(-.05, .22, y)) * (1 - .3 * Math.exp(-(((y - bh + .055) / .012) ** 2)))), mBoot, g); mBoot.side = T.DoubleSide;

    // الغطاء
    const LY = H + .135, lid = new T.Group(); lid.position.y = LY; g.add(lid);
    const rib = [.185, .232, .279], hw = .8, s = v => v * K;
    const band = [[0,.05],[s(.55),.05],[s(.56),0,.02],[s(.625),0,.025],[s(.648),.03,.03],[s(.648),.112,.018],[s(.63),.124,.008],[s(.63),.134,.008],[s(.646),.146,.012]];
    rib.forEach(y => band.push([s(.646),y-.016,.006],[s(.626),y-.006,.006],[s(.626),y+.006,.006],[s(.646),y+.016,.006])); band.push([s(.646),.325,.02],[s(.632),.385,.05],[s(.585),.445,.07],[s(.5),.46,.06],[s(.4),.462],[s(.3),.462],[0,.462]);
    const flat = a => { const d = Math.min(Math.abs(a), Math.PI - Math.abs(a)); return 1 - st(hw - .07, hw, d); };
    const bandGeo = carve(lathe(band, 216, Math.PI / 2), (r, y, a) => y > .15 && y < .31 && r > s(.6) ? r + (s(.638) - r) * flat(a) : r);
    mesh(shadeBy(bandGeo, (y, r) => y > .44 ? .45 + .55 * st(s(.34), s(.47), r) : (r < s(.6) ? .3 : 1) * (.55 + .45 * st(-.01, .06, y)) * (1 - .4 * Math.exp(-(((y - .129) / .012) ** 2))) * (1 - .45 * st(s(.64), s(.626), r) * (y > .15 && y < .31 ? 1 : 0))), mLid, lid);
    for (const a of [0, Math.PI]){ const w = 1.32, m = mesh(new T.CylinderGeometry(s(.6385), s(.6385), .166, 40, 1, true, a - w / 2, w), mName, lid, 0, .232); m.renderOrder = 1; }

    // رقبة الشرب وسدّادتها المسنّنة
    mesh(shadeBy(lathe([[s(.36),.45],[s(.35),.47,.02],[s(.342),.575,.03],[s(.31),.6,.01],[0,.6]], 96), (y, r) => r < s(.312) ? .4 : .5 + .5 * st(.45, .54, y)), mLid, lid);
    const cap = new T.Group(); cap.position.y = .597; lid.add(cap);
    const capP = [[0,0],[s(.27),0],[s(.292),.008,.012],[s(.296),.03,.01]]; for (let i = 0; i <= 7; i++) capP.push([s(.294 - i * .0036), .05 + i * .032]); capP.push([s(.264),.3,.035],[s(.236),.325,.02],[s(.222),.312,.008],[s(.214),.3,.01],[0,.3]);
    const tooth = a => { const q = ((a / TAU * 8) % 1 + 1.5) % 1 - .5; return 1 - st(.115, .15, Math.abs(q)); };
    const capGeo = carve(lathe(capP, 288, Math.PI / 2), (r, y, a) => y > .055 && r > s(.24) ? r - s(.024) * tooth(a) * st(.055, .075, y) * st(.292, .272, y) : r);
    { const p = capGeo.attributes.position; shadeBy(capGeo, (y, r) => r < s(.23) && y > .29 ? .82 : .5 + .5 * st(0, .06, y)); const c = capGeo.attributes.color; for (let i = 0; i < p.count; i++){ const y = p.getY(i), r = Math.hypot(p.getX(i), p.getZ(i)), t = y > .055 && y < .28 && r > s(.24) ? tooth(Math.atan2(p.getX(i), p.getZ(i))) * .3 : 0; if (t) c.setXYZ(i, c.getX(i) * (1 - t), c.getX(i) * (1 - t), c.getX(i) * (1 - t)); } }
    mesh(capGeo, mLid, cap);

    // المفصل والحمّالة
    const hx = s(-.575), hy = .475;
    mesh(new T.RoundedBoxGeometry(s(.34), .075, s(.26), 4, .03), mLid, lid, s(-.41), .492, 0);
    const pin = mesh(new T.CylinderGeometry(.056, .056, s(.36), 32), mLid, lid, hx, hy, 0); pin.rotation.x = Math.PI / 2;
    for (const z of [-1, 1]){ const e = mesh(new T.CylinderGeometry(.026, .026, .012, 20), steel, lid, hx, hy, z * s(.182)); e.rotation.x = Math.PI / 2; }
    const strap = new T.Group(); strap.position.set(hx, hy, 0); lid.add(strap);
    const lift = u => u < .3 ? .3 * st(-.08, .34, u) * 1.02 : .3 + (u - .3) * .06, slope = u => (lift(u + .01) - lift(u - .01)) / .02;
    const pt = (u, v, P, up) => { P.set(-s(u), lift(u), s(v)); up.set(slope(u) / K, 1, 0).normalize(); };
    const ua = .335, ub = .79, hv = .235, len = (ub - ua) * 2 + TAU * hv / 1; // حلقة بيضوية
    mesh(sweep((t, P, up) => { let d = t * len; const L = ub - ua, arc = Math.PI * hv; let u, v;
      if (d < L){ u = ua + d; v = hv; } else if ((d -= L) < arc){ const a = d / hv; u = ub + Math.sin(a) * hv; v = Math.cos(a) * hv; } else if ((d -= arc) < L){ u = ub - d; v = -hv; } else { const a = (d - L) / hv; u = ua - Math.sin(a) * hv * .3; v = -Math.cos(a) * hv; }
      pt(u, v, P, up); }, .098 * K, .085, 132, true), mLid, strap);
    mesh(sweep((t, P, up) => pt(t * .29, 0, P, up), s(.3), .07, 26, false), mLid, strap);

    // to(لون): يبدأ لون جديد. settle(): يثبّته لما يخلص الماي
    function to(hex, now){ settle(); B.value.set(hex); iB.value.copy(inkFor(B.value)); sync(); if (now) settle(); }
    function blend(a, b){ A.value.set(a); B.value.set(b); iA.value.copy(inkFor(A.value)); iB.value.copy(inkFor(B.value)); sync(); }
    function settle(){ A.value.copy(B.value); iA.value.copy(iB.value); sync(); }
    // قطع الغيار: غطاء وقاعدة بلون ثاني، تظهر بقسم الأجزاء فقط
    let lid2, boot2, mLid2, mBoot2, mName2;
    if (o.spare){
      mLid2 = plastic(color); mBoot2 = rubber(color); mName2 = plastic(color); mBoot2.side = T.DoubleSide; mName2.normalMap = embossed(); mName2.normalScale.copy(mName.normalScale); mName2.polygonOffset = true; mName2.polygonOffsetFactor = -1;
      lid2 = lid.clone(true); lid2.traverse(m => { if (m.material === mLid) m.material = mLid2; else if (m.material === mName) m.material = mName2; }); g.add(lid2);
      boot2 = mesh(boot.geometry, mBoot2, g); lid2.visible = boot2.visible = false;
    }
    // from: لون القطعة اللي تطير (فارغ يعني لون الجسم)، hex: لون القطعة اللي تركب
    function swap(part, from, hex){ over[part] = from; sync(); if (part === 'lid'){ mLid2.color.set(hex).multiplyScalar(.95); mName2.color.copy(mLid2.color); } else mBoot2.color.set(hex).multiplyScalar(.93); }
    function reset(){ over.lid = over.boot = null; sync(); }
    // نسخة مستقلة من الغطاء أو القاعدة، تنعرض لوحدها
    const ca = new T.Color(), cb = new T.Color(), tone = (k, ...ms) => (a, b, f) => ms.forEach(m => m.color.lerpColors(ca.set(a), cb.set(b), f).multiplyScalar(k));
    function piece(part, hex){
      const p = new T.Group(); if (part === 'lid'){ const m1 = plastic(hex), m2 = plastic(hex); m2.normalMap = embossed(); m2.normalScale.copy(mName.normalScale); m2.polygonOffset = true; m2.polygonOffsetFactor = -1; const c = lid.clone(true); c.position.set(.42, 0, 0); c.traverse(m => { if (m.material === mLid) m.material = m1; else if (m.material === mName) m.material = m2; }); p.add(c); return {g: p, h: 1, w: 2.35, tone: tone(.95, m1, m2)}; }
      const m = rubber(hex); m.side = T.DoubleSide; mesh(boot.geometry, m, p, 0, .035); return {g: p, h: bh + .04, w: 1.6, tone: tone(.93, m)};
    }
    // l و b: من 0 (القطعة القديمة) إلى 1 (الجديدة بمكانها). cut: فتحة الجدار
    const c01 = v => Math.min(1, Math.max(0, v)), land = t => { const u = t - 1; return 1 + 2.2 * u * u * u + 1.2 * u * u; }; let was = '';
    function pose(l, b, cut){
      const key = l.toFixed(4) + b.toFixed(4) + cut.toFixed(4); if (key === was) return; was = key;
      // القديمة تطلع لجهة اليسار والجديدة تجي من نفس الجهة وتنزل بمكانها، حتى ما وحدة تمر فوق الكلام
      const t = c01(l / .52), n1 = c01((l - .5) / .5), side = (n, e = .62) => { const u = 1 - c01(n / e); return -u * u * 5; }, drop = n => 1 - land(c01((n - .4) / .6));
      lid.visible = t < 1; lid.position.set(-t * t * t * 6, LY + Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) * .62, t * .5); lid.rotation.set(t * .5, t * 1.6, t * t * 1.5);
      const q = c01(b / .52), n2 = c01((b - .5) / .5);
      boot.visible = q < 1; boot.position.set(-(c01((q - .5) / .5) ** 2) * 6, -Math.sin(Math.min(1, q * 1.6) * Math.PI / 2) * .95, q * .4); boot.rotation.set(0, q, c01((q - .5) / .5) ** 2 * 1.2);
      if (lid2){ lid2.visible = n1 > 0; lid2.position.set(side(n1), LY + drop(n1) * .7, 0); lid2.rotation.y = (1 - n1) ** 2 * -7; lid2.rotation.z = side(n1) * -.09; boot2.visible = n2 > 0; boot2.position.set(side(n2, .46), -drop(n2) * 1.05, 0); boot2.rotation.y = (1 - n2) ** 2 * 6; boot2.rotation.z = side(n2) * .07; }
      const k = Math.round(cut * .82 / TAU * N), on = k > 0;
      outer.geometry.setDrawRange(k * po, (N - 2 * k) * po); inner.geometry.setDrawRange(k * pi, (N - 2 * k) * pi); cold.visible = on;
      faces.forEach(f => { f.visible = on; f.rotation.y = CUT + f.userData.s * k / N * TAU - Math.PI / 2; });
    }
    const top = LY + .597 + .32;
    // ظل ناعم وراها يوقع على الكلمة الكبيرة
    let cast = null; if (o.cast){ cast = new T.Mesh(new T.PlaneGeometry(R * 2 + 1.6, top + 1.6), new T.MeshBasicMaterial({map: castTex(R, top), transparent: true, depthWrite: false, opacity: .5, toneMapped: false})); cast.renderOrder = -2; }
    return {g, h: top, top, pose, swap, reset, piece, to, blend, settle, strap, H, R, cast};
  }
  // ظل القنينة على الحائط: مستطيل مدوّر مغبّش
  function castTex(R, h){ return canvasTex(256, 512, (c, w, hh) => { const u = w / (R * 2 + 1.6), v = hh / (h + 1.6); c.filter = 'blur(20px)'; c.fillStyle = '#000'; c.beginPath(); c.roundRect(.8 * u, .8 * v, R * 2 * u, h * v, 20); c.fill(); }); }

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
    return {g, h: 6.55, tick, push, st, moving: () => gsap.isTweening(st) || gsap.isTweening(btn.position), tint: water.material.uniforms};
  }

  /* ---------- قنينة الغاز ---------- */
  function gas(c = '#e9e7e3'){
    const g = new T.Group(), R = .46, H = 2.7;
    mesh(shadeBy(lathe([[0,0],[R-.04,0,.05],[R,.08,.05],[R,.3],[R,H*.6],[R,H-.5,.35],[.2,H-.04,.12],[.16,H+.02]], 96), y => .55 + .45 * st(-.02, .3, y)), coat(c), g);
    mesh(lathe([[0,H],[.19,H,.02],[.19,H+.16,.02],[.13,H+.18,.01],[.13,H+.24,.01],[.17,H+.26,.01],[.17,H+.42,.03],[.06,H+.44,.01],[.06,H+.5,.01],[0,H+.5]], 48), brushed, g);
    mark(g, markMat(c), R + .004, .52, H * .56); ground(g, .7);
    return {g, h: H + .5, w: 1.3};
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
    const P = [[0,0],[.34,.04],[.34,.54],[.34,.56],[.34,1.14],[.34,1.16],[.13,1.62],[.16,1.72],[.16,1.92],[0,1.92]].map(q => new T.Vector2(q[0], q[1] - .96)), geo = new T.LatheGeometry(P, 8), pos = geo.attributes.position, c = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++){ const y = pos.getY(i) + .96, k = y > 1.71 ? [.12, .36, .85] : y > .55 && y < 1.16 ? [.45, .72, .95] : [.86, .95, 1]; c.set(k, i * 3); }
    geo.setAttribute('color', new pos.constructor(c, 3));
    // إضاءة محسوبة على الرؤوس بدل انعكاسات كاملة لكل بكسل، لأن القناني فوق بعض بالآلاف
    const petMat = new T.ShaderMaterial({vertexColors: true,
      vertexShader: 'varying vec3 c,n;void main(){mat4 m=modelViewMatrix*instanceMatrix;n=normalize(mat3(m)*normal);c=color;\n#ifdef USE_INSTANCING_COLOR\nc*=instanceColor;\n#endif\nc*=.6+.26*n.y+.34*max(dot(n,vec3(-.29,.5,.81)),0.);gl_Position=projectionMatrix*(m*vec4(position,1.));}',
      fragmentShader: 'varying vec3 c,n;void main(){float s=max(dot(n,vec3(-.42,.3,.86)),0.);s*=s;s*=s;s*=s;s*=s;gl_FragColor=vec4(c+s*.4,1.);\n#include <colorspace_fragment>\n}'});
    const m = new T.InstancedMesh(geo, petMat, count); m.frustumCulled = false; m.visible = false; return m;
  }

  function studio(canvas){
    const r = new T.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'high-performance'});
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 1, 100);
    const VIEW = 10; cam.position.z = VIEW / 2 / Math.tan(T.MathUtils.degToRad(10));
    // استوديو تصوير منتجات: سوفت بوكس متدرّج كبير، خط ضوء حاد بالجهة الثانية، وحواف تفصل القنينة عن الخلفية
    const soft = (a, b) => canvasTex(128, 128, c => { const im = c.createImageData(128, 128), f = (v, e) => { const d = Math.min(v, 1 - v) / e; return d >= 1 ? 1 : d * d * (3 - 2 * d); };
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++){ const v = 255 * f((x + .5) / 128, a) * f((y + .5) / 128, b), i = (y * 128 + x) * 4; im.data[i] = im.data[i+1] = im.data[i+2] = v; im.data[i+3] = 255; } c.putImageData(im, 0, 0); });
    const env = new T.Scene(), box = (w, h, x, y, z, k, t) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(k, k, k), map: t, blending: 2, transparent: true, depthWrite: false, side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    env.add(new T.Mesh(new T.SphereGeometry(20, 48, 24), new T.ShaderMaterial({side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float k=mix(.2,.62,smoothstep(-.6,.9,p.y));k*=mix(.72,1.15,smoothstep(.2,1.,abs(p.x)));gl_FragColor=vec4(vec3(k),1.);}'})));
    const wideS = soft(.5, .3), hard = soft(.18, .16);
    box(9, 16, -8.5, 1.5, 6, 6, wideS); box(1.3, 12, 8.6, .5, 4.6, 8, hard); box(2.4, 13, 8, 0, -6, 3, wideS); box(2.4, 13, -8, 0, -7, 2.6, wideS); box(12, 8, 0, 10, 3, 4.6, wideS);
    const pm = new T.PMREMGenerator(r); scene.environment = pm.fromScene(env, .012).texture; scene.environmentIntensity = ENV; pm.dispose();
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
  return {bottle, juice, pet, mahboob, thermos, classic, mug, soda, gas, logo, studio};
})();
