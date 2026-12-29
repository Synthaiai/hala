/* قناني البلاستك: موديل حقيقي مكرر بعدد القناني بالضبط. تتكوّم مع السكرول، وتطير لما توصل قنينة هلا */
window.Swarm = (function(){
  let mesh = null, S = null, count = 1095, items = [], last = '', size = 1, o = null, W = 1, H = 1, top = 0;
  function init(studio){
    S = studio; o = new THREE.Object3D(); mesh = Models.pet(2190); S.scene.add(mesh);
    const tints = ['#ffffff', '#ffffff', '#eaf7ff', '#ffffff', '#d4ecff', '#dff7ea'].map(c => new THREE.Color(c));
    for (let i = 0; i < 2190; i++) mesh.setColorAt(i, tints[i * 7 % 6]);
  }
  // top: أعلى نقطة للكومة بالبكسل، تحت الكلام دائماً
  function layout(w, h, t){
    W = w; H = h; top = t; items = []; let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, room = H - top;
    size = Math.sqrt(W * room * 5 / count / .34); // طول القنينة بالبكسل
    for (let i = 0; i < count; i++){
      const q = (i + .5) / count, fx = (i * .6180339 + rnd() * .03) % 1, hill = .8 + .2 * Math.sin(fx * 7.3 + 1) * Math.cos(fx * 3.1), y = H + size * .3 - q * room * hill, x = (fx * 1.08 - .04) * W;
      const dx = x - W / 2, dy = y - H * .55, d = Math.hypot(dx, dy) || 1;
      items.push({q, x, y, z: -2.6 + rnd() * 1.9, rx: rnd() * 6.28, ry: rnd() * 6.28, rz: (rnd() < .5 ? -1 : 1) * (1.05 + rnd() * .9), k: rnd(), ux: dx / d, uy: dy / d, d: d / Math.hypot(W, H)});
    }
    if (mesh) mesh.count = count; last = '';
  }
  const back = t => t < .72 ? (t / .72) ** 2 : 1 - .07 * Math.sin((t - .72) / .28 * Math.PI); // سقوط وبعده نطّة صغيرة
  function draw(p, boom, y0){ // p تكوّم، boom انفجار، y0 موقع القسم بالشاشة
    if (!mesh) return ''; const u = S.VIEW / S.H, big = W > 820; mesh.visible = p > 0 && boom < 1; if (!mesh.visible) return '0'; mesh.position.y = -y0 * u;
    const key = p.toFixed(4) + boom.toFixed(4) + count; if (key === last) return key + y0.toFixed(1); last = key;
    const s = size * u / 1.92, far = Math.hypot(W, H);
    for (let i = 0; i < items.length; i++){
      const q = items[i], t = Math.min(1, Math.max(0, (p - q.q * .78) / .22)), st = boom > 0 ? -1 : t >= 1 ? 1 : t <= 0 ? 0 : -1; if (st >= 0 && q.st === st) continue; q.st = st; // الواقفة ما تنحسب مرة ثانية
      // تنصب من وسط الشاشة وتتوزع، حتى ما تمر فوق الكلام
      const f = back(t), drop = (1 - f) * (big ? q.y + size * 1.5 : q.y - top + size), xx = big ? q.x + (1 - Math.min(1, f) ** 1.7) * (W * .485 + (q.x - W / 2) * .13 - q.x) : q.x;
      const b = Math.min(1, Math.max(0, (boom - q.d * .16) / .84)), e = 1 - (1 - b) ** 2.2, go = e * far * (.75 + q.k * .5);
      o.position.set((xx + q.ux * go - W / 2) * u, (S.H / 2 - (q.y - drop + (q.uy - .35) * go)) * u, q.z + e * q.k * 7);
      o.rotation.set(q.rx + e * 5 * q.k, q.ry + (1 - f) * 4, q.rz + (1 - f) * 3 * (q.k - .5) + e * 6 * (q.k - .5)); o.scale.setScalar(big ? (t > 0 ? s : 0) : s * Math.min(1, t * 5)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true; return key + y0.toFixed(1);
  }
  return {init, layout, draw, hide(){ if (mesh) mesh.visible = false; }, set(n){ count = n; layout(W, H, top); }, get count(){ return count; }};
})();
