// 3D Stage
window.Stage3D = (function () {
  const host = document.getElementById('stage');
  if (!window.THREE) return null;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch (e) { return null; }

  const T = window.THREE;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  host.classList.add('has-3d');

  const C = { primary: '#0F766E', secondary: '#0D9488', blue: '#1E40AF', softBlue: '#DBEAFE', mint: '#F0FDFA', white: '#FFFFFF', text: '#102A43', border: '#CBD5E1' };
  const mat = (hex, rough = .42) => new T.MeshStandardMaterial({ color: new T.Color(hex).convertSRGBToLinear(), roughness: rough, metalness: .05 });
  const mesh = (geo, material, parent, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, material); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };

  function extrude(shape, depth, bevel) {
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 28 });
    g.center(); return g;
  }
  function roundedBox(w, h, d, r) {
    const b = Math.min(r * .5, d * .3);
    const W = w - b * 2, H = h - b * 2, x = -W / 2, y = -H / 2;
    const s = new T.Shape();
    s.moveTo(x + r, y); s.lineTo(x + W - r, y); s.quadraticCurveTo(x + W, y, x + W, y + r);
    s.lineTo(x + W, y + H - r); s.quadraticCurveTo(x + W, y + H, x + W - r, y + H);
    s.lineTo(x + r, y + H); s.quadraticCurveTo(x, y + H, x, y + H - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return extrude(s, Math.max(d - b * 2, .01), b);
  }
  function crossMesh(size, material, parent, x, y, z) {
    const g = new T.Group(); g.position.set(x, y, z); parent.add(g);
    mesh(roundedBox(size, size * .34, size * .3, .04), material, g);
    mesh(roundedBox(size * .34, size, size * .3, .04), material, g);
    return g;
  }

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, .1, 60);
  scene.add(new T.HemisphereLight(0xffffff, 0xa7c4c2, .78));
  const sun = new T.DirectionalLight(0xffffff, .78);
  sun.position.set(1.2, 9, 3.5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
  sun.shadow.radius = 4; sun.shadow.bias = -.0005;
  scene.add(sun);
  const rim = new T.DirectionalLight(0xdbeafe, .35); rim.position.set(-5, 3, -3); scene.add(rim);

  const world = new T.Group(); scene.add(world);
  const ground = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: .14 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -1.62; ground.receiveShadow = true; world.add(ground);

  /* --- pedestal under the service model --- */
  mesh(new T.CylinderGeometry(1.28, 1.36, .24, 64), mat(C.white), world, 0, -1.49, 0);
  mesh(new T.CylinderGeometry(1.0, 1.05, .18, 64), mat(C.primary), world, 0, -1.28, 0);
  const halo = mesh(new T.TorusGeometry(1.55, .028, 12, 100), mat(C.secondary), world, 0, .05, -.35);
  halo.castShadow = false; halo.rotation.set(1.25, .15, 0);
  const bead = mesh(new T.SphereGeometry(.11, 24, 24), mat(C.blue), world);

  /* --- service models --- */
  const builders = {
    family(g) {
      const s = new T.Shape();
      s.moveTo(0, .55);
      s.bezierCurveTo(-.15, 1.05, -1.05, 1.0, -1.05, .3);
      s.bezierCurveTo(-1.05, -.25, -.45, -.6, 0, -1.0);
      s.bezierCurveTo(.45, -.6, 1.05, -.25, 1.05, .3);
      s.bezierCurveTo(1.05, 1.0, .15, 1.05, 0, .55);
      mesh(extrude(s, .3, .18), mat(C.primary, .3), g);
      crossMesh(.62, mat(C.white), g, 0, .08, .37);
    },
    pediatrics(g) {
      const block = (hex, x, y, z, r) => {
        const b = new T.Group(); b.position.set(x, y, z); b.rotation.y = r; g.add(b);
        mesh(roundedBox(.82, .82, .82, .12), mat(hex), b);
        return b;
      };
      crossMesh(.4, mat(C.white), block(C.primary, -.47, -.45, 0, .18), 0, 0, .43);
      mesh(new T.SphereGeometry(.2, 32, 32), mat(C.white), block(C.blue, .48, -.45, .1, -.22), 0, 0, .4).scale.z = .35;
      mesh(new T.TorusGeometry(.18, .065, 16, 40), mat(C.primary), block(C.softBlue, .02, .4, .02, .3), 0, 0, .43);
    },
    internal(g) {
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const t = (i / 40) * Math.PI;
        pts.push(new T.Vector2(Math.max(0.001, .92 * Math.sin(t) * Math.sin(t / 2)), .98 * Math.cos(t)));
      }
      pts.reverse();
      mesh(new T.LatheGeometry(pts, 56), mat(C.primary, .25), g);
      const line = [[-.9, 0], [-.45, 0], [-.28, .3], [-.05, -.42], [.17, .48], [.34, -.1], [.5, 0], [.9, 0]]
        .map(p => new T.Vector3(p[0], p[1] - .3, .86 - p[0] * p[0] * .32));
      const path = new T.CurvePath();
      for (let i = 0; i < line.length - 1; i++) path.add(new T.LineCurve3(line[i], line[i + 1]));
      mesh(new T.TubeGeometry(path, 160, .05, 10, false), mat(C.white), g);
    },
    dermatology(g) {
      mesh(new T.CylinderGeometry(.74, .7, .96, 56), mat(C.white, .22), g, 0, -.42, 0);
      mesh(new T.CylinderGeometry(.755, .755, .46, 56), mat(C.softBlue), g, 0, -.44, 0);
      mesh(new T.CylinderGeometry(.77, .77, .18, 56), mat(C.primary), g, 0, .13, 0);
      [[.5, .17, .32], [.34, .15, .5], [.18, .12, .66]].forEach(([r, tube, y]) => {
        const ring = mesh(new T.TorusGeometry(r, tube, 20, 56), mat(C.mint, .6), g, 0, y, 0);
        ring.rotation.x = Math.PI / 2;
      });
      mesh(new T.SphereGeometry(.14, 24, 24), mat(C.mint, .6), g, .02, .8, 0);
      crossMesh(.32, mat(C.primary), g, 0, -.44, .76);
    },
    dental(g) {
      const s = new T.Shape();
      s.moveTo(0, .55);
      s.bezierCurveTo(.25, .75, .8, .95, .88, .38);
      s.bezierCurveTo(.96, -.1, .62, -.28, .57, -.62);
      s.bezierCurveTo(.52, -1.12, .27, -1.14, .2, -.68);
      s.bezierCurveTo(.15, -.28, .08, -.2, 0, -.2);
      s.bezierCurveTo(-.08, -.2, -.15, -.28, -.2, -.68);
      s.bezierCurveTo(-.27, -1.14, -.52, -1.12, -.57, -.62);
      s.bezierCurveTo(-.62, -.28, -.96, -.1, -.88, .38);
      s.bezierCurveTo(-.8, .95, -.25, .75, 0, .55);
      mesh(extrude(s, .34, .17), mat(C.white, .2), g);
      crossMesh(.4, mat(C.primary), g, .05, .18, .38);
    }
  };
  const hero = new T.Group(); hero.position.set(0, -.02, 0); world.add(hero);
  let heroId = null, pop = 1;
  function setService(id) {
    if (id === heroId) return;
    heroId = id;
    while (hero.children.length) {
      const old = hero.children[0]; hero.remove(old);
      old.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
    const g = new T.Group(); hero.add(g);
    (builders[id] || builders.family)(g);
    pop = calm ? 1 : 0;
    wake();
  }

  /* --- desk calendar (shows the selected date) --- */
  const calCanvas = document.createElement('canvas'); calCanvas.width = 512; calCanvas.height = 600;
  const calTex = new T.CanvasTexture(calCanvas);
  calTex.encoding = T.sRGBEncoding; calTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const cal = new T.Group(); cal.position.set(-2.12, -.55, .15); cal.rotation.set(0, .36, 0); world.add(cal);
  mesh(roundedBox(1.54, 1.84, .3, .12), mat(C.primary), cal, 0, 0, -.06);
  const page = new T.Mesh(new T.PlaneGeometry(1.34, 1.57), new T.MeshBasicMaterial({ map: calTex, toneMapped: false }));
  page.position.set(0, -.06, .11); cal.add(page);
  [-.42, .42].forEach(x => mesh(new T.TorusGeometry(.13, .035, 12, 32), mat(C.border, .25), cal, x, .94, -.02).rotation.y = Math.PI / 2);
  mesh(roundedBox(1.7, .16, .72, .06), mat(C.white), cal, 0, -.99, -.1);
  let dateInfo = { day: '', weekday: '', month: '' }, pageFlip = 1;
  function drawPage() {
    const x = calCanvas.getContext('2d');
    x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, 512, 600);
    x.fillStyle = C.softBlue; x.fillRect(0, 0, 512, 150);
    x.fillStyle = C.blue; x.font = '800 70px Cairo, sans-serif'; x.fillText(dateInfo.month, 256, 80);
    x.fillStyle = C.text; x.font = '800 250px Cairo, sans-serif'; x.fillText(dateInfo.day, 256, 325);
    x.fillStyle = C.primary; x.font = '700 72px Cairo, sans-serif'; x.fillText(dateInfo.weekday, 256, 512);
    calTex.needsUpdate = true;
  }
  function setDate(info) {
    const changed = info.day !== dateInfo.day || info.month !== dateInfo.month;
    dateInfo = info; drawPage();
    if (changed && !calm) pageFlip = 0;
    wake();
  }
  if (document.fonts) document.fonts.load('800 100px Cairo', 'نوفمبر 28').then(() => { drawPage(); wake(); }).catch(() => {});

  /* --- clock (hands move to the selected time) --- */
  const clock = new T.Group(); clock.position.set(2.1, -.42, .1); clock.rotation.y = -.36; world.add(clock);
  mesh(new T.CylinderGeometry(.82, .82, .26, 64), mat(C.primary), clock).rotation.x = Math.PI / 2;
  mesh(new T.CylinderGeometry(.68, .68, .05, 64), mat(C.white, .6), clock, 0, 0, .13).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, big = i % 3 === 0;
    const tick = mesh(new T.BoxGeometry(big ? .05 : .025, big ? .13 : .07, .02), mat(C.text), clock, Math.sin(a) * .55, Math.cos(a) * .55, .17);
    tick.rotation.z = -a;
  }
  function hand(len, width, hex, z) {
    const pivot = new T.Group(); pivot.position.z = z; clock.add(pivot);
    mesh(roundedBox(width, len, .04, width * .4), mat(hex), pivot, 0, len / 2 - .06, 0);
    return pivot;
  }
  const hourHand = hand(.38, .085, C.text, .2), minuteHand = hand(.56, .058, C.blue, .24);
  mesh(new T.SphereGeometry(.07, 24, 24), mat(C.primary), clock, 0, 0, .27);
  mesh(roundedBox(.9, .22, .5, .08), mat(C.white), clock, 0, -.92, -.04);
  mesh(new T.CylinderGeometry(.07, .07, .14, 20), mat(C.border), clock, 0, -.78, -.04);
  const tilesBase = -1.5;
  mesh(new T.CylinderGeometry(.72, .78, .14, 48), mat(C.softBlue), world, -2.12, tilesBase - .04, .1);
  mesh(new T.CylinderGeometry(.62, .68, .14, 48), mat(C.softBlue), world, 2.1, tilesBase - .04, .1);

  /* hand targets, radians clockwise from 12. Idle pose reads 10:10. */
  let target = { h: -Math.PI / 3, m: Math.PI / 3 };
  function setTime(t) {
    target = t
      ? { h: ((t.h % 12) + t.m / 60) / 12 * Math.PI * 2, m: t.m / 60 * Math.PI * 2 }
      : { h: -Math.PI / 3, m: Math.PI / 3 };
    wake();
  }

  /* --- pointer parallax + drag to rotate --- */
  let px = 0, py = 0, drag = null, spin = 0;
  host.addEventListener('pointerdown', e => { drag = { x: e.clientX, from: spin }; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
    if (drag) spin = Math.max(-.7, Math.min(.7, drag.from + (e.clientX - drag.x) / r.width * 1.6));
    wake();
  });
  const release = () => { drag = null; spin = 0; wake(); };
  host.addEventListener('pointerup', release);
  host.addEventListener('pointercancel', release);
  host.addEventListener('pointerleave', () => { px = py = 0; wake(); });

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole 6.2-unit-wide composition in frame at any aspect ratio
    const half = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(3.9 / (2 * half), 6.8 / (2 * half * camera.aspect));
    camera.position.set(0, dist * .16, dist);
    camera.lookAt(0, -.34, 0);
    camera.updateProjectionMatrix();
    wake();
  }

  let visible = true, raf = 0, last = 0, time = 0;
  function frame(now) {
    raf = 0;
    const dt = Math.min((now - last) / 1000 || .016, .05); last = now; time += dt;
    const k = calm ? 1 : 1 - Math.pow(.002, dt);
    world.rotation.y += ((spin + (calm ? 0 : px * .22)) - world.rotation.y) * k;
    world.rotation.x += ((calm ? 0 : py * .07) - world.rotation.x) * k;
    pop = Math.min(1, pop + dt * 1.8);
    const e = 1 - Math.pow(1 - pop, 3);
    hero.scale.setScalar(.2 + .8 * e + Math.sin(pop * Math.PI) * .1);
    hero.rotation.y = (1 - e) * -Math.PI * 1.5 + (calm ? 0 : Math.sin(time * .6) * .32);
    hero.position.y = -.02 + (calm ? 0 : Math.sin(time * 1.3) * .07);
    pageFlip = Math.min(1, pageFlip + dt * 2.4);
    page.scale.y = Math.max(.02, 1 - Math.pow(1 - pageFlip, 3));
    [[hourHand, target.h], [minuteHand, target.m]].forEach(([pivot, goal]) => {
      let diff = -goal - pivot.rotation.z;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      pivot.rotation.z += diff * k;
    });
    const a = calm ? .7 : time * .45;
    bead.position.set(Math.cos(a) * 1.55, .05 + Math.sin(a) * 1.55 * .315, -.35 + Math.sin(a) * 1.5);
    renderer.render(scene, camera);
    if (!calm && visible && !document.hidden) wake();
  }
  function wake() { if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(frame); }

  if (window.ResizeObserver) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);
  if (window.IntersectionObserver) new IntersectionObserver(en => { visible = en[0].isIntersecting; if (visible) wake(); }).observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  resize();
  return { setService, setDate, setTime };
})();

// Booking App
(function () {
  /* ---------- DATA (placeholder — replace with WF-01 response) ---------- */
  const SERVICES = [
    { id:'family', name:'طب الأسرة والطب العام', desc:'فحص وقائي شامل ومتابعة الحالات الشائعة والمزمنة', icon:'health_and_safety', duration:'30 دقيقة', price:150, prep:'يفضل إحضار أي سجلات طبية سابقة أو قائمة الأدوية الحالية للمعاينة.' },
    { id:'pediatrics', name:'استشارات طب الأطفال', desc:'متابعة النمو، التطعيمات، وفحص حديثي الولادة', icon:'child_care', duration:'30 دقيقة', price:200, prep:'يرجى إحضار كارت التطعيمات ودفتر المتابعة الخاص بالطفل لتحديث السجل.' },
    { id:'internal', name:'عيادة الباطنية والسكري', desc:'ضبط السكر التراكمي والضغط وفحوصات القلب الدورية', icon:'vital_signs', duration:'45 دقيقة', price:250, prep:'يفضل الصيام 8 ساعات في حال الحاجة لتحاليل السكر التراكمي ووظائف الدهون.' },
    { id:'dermatology', name:'الأمراض الجلدية والعناية', desc:'تشخيص وعلاج مشكلات البشرة والشعر والحساسية الجلدية', icon:'dermatology', duration:'30 دقيقة', price:220, prep:'يفضل الحضور بدون مستحضرات تجميل على المنطقة المراد فحصها لتقييم أدق.' },
    { id:'dental', name:'طب الأسنان العلاجي', desc:'فحص شامل، تنظيف احترافي، حشوات دقيقة وعلاج الجذور', icon:'dentistry', duration:'45 دقيقة', price:180, prep:'يرجى إبلاغ الطبيب مسبقاً في حال وجود حساسية تجاه التخدير أو تناول مميعات الدم.' }
  ];
  const IMG = 'https://lh3.googleusercontent.com/aida-public/';
  const DOCTORS = [
    { id:'doc-fahad', name:'د. عبد الرحمن الفهد', short:'د. عبد الرحمن', title:'استشاري طب الأسرة', service:'family', initials:'ع ف', avatar:IMG+'AB6AXuBx-fpctcyQb1lCoCMb1GELDv2K6Tz8W9vtYoWQvkI2cCHSL2n5cB-FZZMI4b6qJ2BIAnnZZGKA9QawyzcH813gmN7c0v0zi3iFt6epUWrhLbKHqgo7cnWaYkhadADDXBrNCtw7LiqGDRYIt4v98dXGqgvg_tzp4qpjLU2FE0wCcmv5RVl2SR165Wc-gkVyobO7Y07DedtZcaeI19UFyBihjXCb-mhTw2FDJVGrrNA' },
    { id:'doc-maha', name:'د. مها السبيعي', short:'د. مها السبيعي', title:'أخصائية طب الأسرة', service:'family', initials:'م س', avatar:'' },
    { id:'doc-sara', name:'د. سارة الأحمد', short:'د. سارة الأحمد', title:'أخصائية طب الأطفال وحديثي الولادة', service:'pediatrics', initials:'س أ', avatar:IMG+'AB6AXuB7hWEEhLP6ED7XK4o0gliFFXj3xGFLTXoeTgTk5zTxmX3c8nMealORV5voW31HEk_KLAUM-78UvI7ndU2UI1Rlwpgfw0FLDGeWfXg7hlHfjUfTfofaQX9sBtLezierYQHsM_-2D8IdQQKPnXTZEzLbETglzc5Yv9b3ThlgX0vsZGC19xaVY_D0L3S9pM1cyifa92lzYKwGGdxXyRnpOyZzQm89mAPIy_UZWzuC2a0' },
    { id:'doc-youssef', name:'د. يوسف الدوسري', short:'د. يوسف الدوسري', title:'استشاري طب الأطفال', service:'pediatrics', initials:'ي د', avatar:'' },
    { id:'doc-tariq', name:'د. طارق المنصوري', short:'د. طارق المنصوري', title:'استشاري الباطنية وأمراض القلب', service:'internal', initials:'ط م', avatar:IMG+'AB6AXuBllSgYSsBl25Wz9a5-JXYHgdOohoM55z_kF1G2qXj-g8k6H-bBU5EZU7xwIhpOqJZ3rU9WHV12mA1ZEbgRIuvMJWAvHV2C59zq2LKkhHw5Vn9JOJejnsKpnzKEJ8pan8q75rPg5ofZArdvYtTFYnBWgyEyLFb8Xq2iShTNsFWrajvh5VKiCWUKNRAyle6NyJ5IHlIhQFJ6pwsUzbYAD_6visJ6aTuUnQp3-z9dj7E' },
    { id:'doc-noura', name:'د. نورة العتيبي', short:'د. نورة العتيبي', title:'استشارية الأمراض الجلدية', service:'dermatology', initials:'ن ع', avatar:'' },
    { id:'doc-khalid', name:'د. خالد الزهراني', short:'د. خالد الزهراني', title:'أخصائي علاج الجذور والأسنان', service:'dental', initials:'خ ز', avatar:'' }
  ];
  const PERIODS = { morning:'الصباحية', afternoon:'الظهيرة', evening:'المسائية' };
  const TEMPLATES = {
    morning:['08:30 ص','09:00 ص','09:30 ص','10:00 ص','10:30 ص','11:00 ص'],
    afternoon:['01:00 م','01:30 م','02:00 م','02:30 م','03:00 م','03:30 م'],
    evening:['05:30 م','06:00 م','06:30 م','07:00 م','07:30 م','08:30 م']
  };
  const DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

  /* ---------- UTILITIES ---------- */
  const $ = id => document.getElementById(id);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const show = (el, on) => el.classList.toggle('hidden', !on);
  const today = new Date(); today.setHours(0,0,0,0);
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const keyOf = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const dateOf = k => { const [y,m,d] = k.split('-').map(Number); return new Date(y, m-1, d); };
  const dayName = d => keyOf(d) === keyOf(today) ? 'اليوم' : keyOf(d) === keyOf(addDays(today,1)) ? 'غداً' : DAYS[d.getDay()];
  const shortDate = d => `${dayName(d)}، ${d.getDate()} ${MONTHS[d.getMonth()]}`;
  const fullDate = d => `${DAYS[d.getDay()]}، ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  function clockOf(label) {
    const [hm, suffix] = label.split(' ');
    const [h, m] = hm.split(':').map(Number);
    return { h: (h % 12) + (suffix === 'م' ? 12 : 0), m };
  }
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return Math.abs(h); }

  /* ---------- AVAILABILITY (demo generator — replace with WF-02) ---------- */
  function slotsFor(dateKey, serviceId, doctorId) {
    const date = dateOf(dateKey);
    if (date.getDay() === 5 || date < today) return [];
    const pool = DOCTORS.filter(d => d.service === serviceId && (doctorId === 'any' || d.id === doctorId));
    if (!pool.length) return [];
    const now = new Date(), out = [];
    Object.keys(TEMPLATES).forEach(period => TEMPLATES[period].forEach((time, i) => {
      const seed = hash(`${dateKey}-${serviceId}-${doctorId}-${period}-${i}`);
      if (seed % 10 >= 5) return;
      const t = clockOf(time);
      const startsAt = new Date(date); startsAt.setHours(t.h, t.m);
      if (startsAt <= now) return; // never offer a time that has already passed
      const doc = pool[seed % pool.length];
      out.push({ id:`${dateKey}_${period}_${i}_${doc.id}`, time, period, doctorId:doc.id, doctorShort:doc.short });
    }));
    return out;
  }
  function density(dateKey) {
    const n = slotsFor(dateKey, state.serviceId, state.doctorId).length;
    return n === 0 ? 'off' : n <= 5 ? 'limited' : 'open';
  }

  /* ---------- STATE ---------- */
  const state = { step:1, serviceId:'family', doctorId:'any', dateKey:keyOf(today), period:'morning', slot:null, visit:'كشف جديد', query:'', month:null, submitting:false };
  const service = () => SERVICES.find(s => s.id === state.serviceId);

  function firstOpenDate() {
    for (let i = 0; i < 60; i++) { const k = keyOf(addDays(today, i)); if (slotsFor(k, state.serviceId, state.doctorId).length) return k; }
    return keyOf(today);
  }
  function fitSelection() {
    let list = slotsFor(state.dateKey, state.serviceId, state.doctorId);
    if (!list.length) { state.dateKey = firstOpenDate(); list = slotsFor(state.dateKey, state.serviceId, state.doctorId); }
    if (list.length && !list.some(s => s.period === state.period)) state.period = list[0].period;
  }
  function pickDate(k) { state.dateKey = k; state.slot = null; fitSelection(); renderAll(); }

  function feedback(msg) { $('feedback-text').textContent = msg || ''; show($('feedback'), !!msg); }
  $('feedback-close').onclick = () => feedback('');

  function avatarHTML(doc) {
    return doc.avatar ? `<img src="${doc.avatar}" alt="" data-initials="${doc.initials}">` : doc.initials;
  }
  function guardImages(root) {
    root.querySelectorAll('img[data-initials]').forEach(img => img.addEventListener('error', () => { img.parentElement.textContent = img.dataset.initials; }));
  }
  /* keeps keyboard focus on the same control after a list is re-rendered */
  function refocus(container, attr, value) { const el = container.querySelector(`[${attr}="${value}"]`); if (el) el.focus({ preventScroll:true }); }

  /* ---------- SERVICE DROPDOWN ---------- */
  const ddTrigger = $('dd-trigger'), ddPanel = $('dd-panel'), search = $('search');
  function renderService() {
    const s = service();
    $('trigger-icon').textContent = s.icon;
    $('trigger-name').textContent = s.name;
    $('trigger-duration').textContent = s.duration;
    $('trigger-price').textContent = `${s.price} ر.س`;
    $('prep-note').textContent = s.prep;
  }
  function renderOptions() {
    const q = state.query.trim();
    const list = SERVICES.filter(s => !q || s.name.includes(q) || s.desc.includes(q));
    show($('search-clear'), !!q);
    $('options').innerHTML = list.length ? list.map(s => `
      <button type="button" class="opt" role="option" aria-selected="${s.id === state.serviceId}" data-option="${s.id}">
        <span class="row"><span class="cube"><span class="ms">${s.icon}</span></span><span><b>${s.name}</b><small>${s.desc}</small></span></span>
        <span class="opt-end"><strong>${s.price} ر.س</strong><small>${s.duration}</small></span>
      </button>`).join('')
      : `<div class="dd-empty">لا توجد خدمة مطابقة لـ "${esc(q)}". جرّب كلمة أخرى.</div>`;
  }
  function openDD(on) {
    show(ddPanel, on); ddTrigger.setAttribute('aria-expanded', on);
    if (on) { state.query = ''; search.value = ''; renderOptions(); setTimeout(() => search.focus({ preventScroll:true }), 60); }
  }
  ddTrigger.onclick = () => openDD(ddPanel.classList.contains('hidden'));
  search.oninput = () => { state.query = search.value; renderOptions(); };
  $('search-clear').onclick = e => { e.stopPropagation(); state.query = search.value = ''; renderOptions(); search.focus(); };
  $('options').onclick = e => {
    const b = e.target.closest('[data-option]'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.option !== state.serviceId) { state.serviceId = b.dataset.option; state.doctorId = 'any'; state.slot = null; fitSelection(); }
    openDD(false); renderAll(); ddTrigger.focus({ preventScroll:true });
  };
  document.addEventListener('click', e => { if (!$('dd').contains(e.target)) openDD(false); });
  $('dd').addEventListener('keydown', e => {
    if (ddPanel.classList.contains('hidden')) return;
    if (e.key === 'Escape') { openDD(false); ddTrigger.focus(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = all('#options .opt'); if (!items.length) return;
      e.preventDefault();
      const i = items.indexOf(document.activeElement), step = e.key === 'ArrowDown' ? 1 : -1;
      items[i < 0 ? 0 : (i + step + items.length) % items.length].focus();
    }
  });

  /* ---------- DOCTORS ---------- */
  function renderDoctors() {
    const box = $('doctor-chips');
    box.innerHTML = `
      <button type="button" class="doc" data-doc="any" aria-pressed="${state.doctorId === 'any'}">
        <span class="avatar"><span class="ms">bolt</span></span><b>أي طبيب متاح</b><small>أقرب موعد تلقائياً</small>
      </button>` + DOCTORS.filter(d => d.service === state.serviceId).map(d => `
      <button type="button" class="doc" data-doc="${d.id}" aria-pressed="${state.doctorId === d.id}">
        <span class="avatar">${avatarHTML(d)}</span><b>${d.name}</b><small>${d.title}</small>
      </button>`).join('');
    guardImages(box);
  }
  $('doctor-chips').onclick = e => {
    const b = e.target.closest('[data-doc]'); if (!b || b.dataset.doc === state.doctorId) return;
    state.doctorId = b.dataset.doc; state.slot = null; fitSelection(); renderAll();
    refocus($('doctor-chips'), 'data-doc', state.doctorId);
  };

  /* ---------- 14-DAY STRIP ---------- */
  function renderStrip() {
    const days = Array.from({ length:14 }, (_, i) => addDays(today, i));
    if (!days.some(d => keyOf(d) === state.dateKey)) days.unshift(dateOf(state.dateKey));
    const label = d => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    const a = days[0], z = days[days.length - 1];
    $('strip-month').textContent = label(a) === label(z) ? label(a)
      : a.getFullYear() === z.getFullYear() ? `${MONTHS[a.getMonth()]} / ${label(z)}` : `${label(a)} / ${label(z)}`;
    $('date-strip').innerHTML = days.map(d => {
      const k = keyOf(d), dens = density(k);
      const word = dens === 'open' ? 'متاح' : dens === 'limited' ? 'محدود' : d.getDay() === 5 ? 'إجازة' : 'لا مواعيد';
      return `<button type="button" class="key day" data-date="${k}" aria-pressed="${k === state.dateKey}" aria-label="${fullDate(d)}، ${word}" ${dens === 'off' ? 'disabled' : ''}>
        <span>${dayName(d)}</span><strong>${d.getDate()}</strong><span>${MONTHS[d.getMonth()]}</span>
        <em><i class="dot ${dens}"></i>${word}</em></button>`;
    }).join('');
  }
  function revealSelectedDay() {
    const rail = $('date-strip'), el = rail.querySelector('[aria-pressed="true"]');
    if (!el) return;
    const r = rail.getBoundingClientRect(), b = el.getBoundingClientRect();
    if (b.left < r.left || b.right > r.right) rail.scrollBy({ left: (b.left + b.width/2) - (r.left + r.width/2) });
  }
  $('date-strip').onclick = e => {
    const b = e.target.closest('[data-date]'); if (!b || b.disabled) return;
    const left = $('date-strip').scrollLeft;
    pickDate(b.dataset.date);
    $('date-strip').style.scrollBehavior = 'auto'; $('date-strip').scrollLeft = left; $('date-strip').style.scrollBehavior = '';
    refocus($('date-strip'), 'data-date', state.dateKey);
  };
  $('strip-prev').onclick = () => $('date-strip').scrollBy({ left:264 });
  $('strip-next').onclick = () => $('date-strip').scrollBy({ left:-264 });

  /* ---------- PERIODS + SLOTS ---------- */
  let currentSlots = [];
  function renderSlots() {
    currentSlots = slotsFor(state.dateKey, state.serviceId, state.doctorId);
    $('date-readable').textContent = shortDate(dateOf(state.dateKey));
    $('slot-count').textContent = `المواعيد المتاحة: ${currentSlots.length}`;
    all('.tab').forEach(t => {
      const on = t.dataset.period === state.period;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      t.querySelector('i').textContent = currentSlots.filter(s => s.period === t.dataset.period).length;
    });
    const list = currentSlots.filter(s => s.period === state.period);
    if (!list.length) {
      const alt = currentSlots[0] && currentSlots[0].period;
      $('slots').innerHTML = `<div class="empty"><span class="ms">event_busy</span><b>لا توجد مواعيد في الفترة ${PERIODS[state.period]} لهذا اليوم</b>
        ${alt ? `<button type="button" class="btn btn-primary" data-alt="${alt}">عرض مواعيد الفترة ${PERIODS[alt]}</button>` : '<span>اختر يوماً آخر من الشريط أو من التقويم الكامل.</span>'}</div>`;
      return;
    }
    $('slots').innerHTML = list.map(s => `
      <button type="button" class="key slot" data-slot="${s.id}" aria-pressed="${!!state.slot && state.slot.id === s.id}">
        ${s.id === currentSlots[0].id ? '<span class="earliest">الأقرب</span>' : ''}
        <strong><bdi>${s.time}</bdi></strong>
        ${state.doctorId === 'any' ? `<small>${s.doctorShort}</small>` : ''}
      </button>`).join('');
  }
  $('slots').onclick = e => {
    const alt = e.target.closest('[data-alt]');
    if (alt) { state.period = alt.dataset.alt; renderSlots(); return; }
    const b = e.target.closest('[data-slot]'); if (!b) return;
    state.slot = currentSlots.find(s => s.id === b.dataset.slot) || null;
    feedback(''); renderSlots(); renderTicket();
    flash($('t-time-row'));
    refocus($('slots'), 'data-slot', b.dataset.slot);
  };
  all('.tab').forEach(t => t.onclick = () => { state.period = t.dataset.period; renderSlots(); });
  document.querySelector('.tabs').addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const keys = Object.keys(PERIODS);
    state.period = keys[(keys.indexOf(state.period) + (e.key === 'ArrowLeft' ? 1 : 2)) % 3];
    renderSlots(); document.querySelector('.tab[aria-selected="true"]').focus();
  });

  /* ---------- CALENDAR MODAL ---------- */
  const modal = $('modal'); let opener = null;
  function renderCalendar() {
    const y = state.month.getFullYear(), m = state.month.getMonth();
    $('cal-title').textContent = `${MONTHS[m]} ${y}`;
    $('cal-prev').disabled = y === today.getFullYear() && m === today.getMonth();
    let html = '<span></span>'.repeat(new Date(y, m, 1).getDay());
    for (let n = 1; n <= new Date(y, m+1, 0).getDate(); n++) {
      const d = new Date(y, m, n), k = keyOf(d), dens = density(k);
      const word = dens === 'open' ? 'متاح' : dens === 'limited' ? 'محدود' : 'غير متاح';
      html += `<button type="button" class="key cal-day" data-cal="${k}" aria-pressed="${k === state.dateKey}" aria-label="${fullDate(d)}، ${word}" ${dens === 'off' ? 'disabled' : ''}>
        <span>${n}</span>${dens === 'off' ? '' : `<i class="dot ${dens}"></i>`}</button>`;
    }
    $('cal-grid').innerHTML = html;
  }
  function openCal() {
    opener = document.activeElement;
    const d = dateOf(state.dateKey); state.month = new Date(d.getFullYear(), d.getMonth(), 1);
    renderCalendar(); show(modal, true); document.body.style.overflow = 'hidden'; $('close-cal').focus();
  }
  function closeCal() { show(modal, false); document.body.style.overflow = ''; if (opener) opener.focus({ preventScroll:true }); }
  function turnMonth(step) {
    state.month = new Date(state.month.getFullYear(), state.month.getMonth() + step, 1);
    renderCalendar(); flash($('cal-grid'), 'flip');
  }
  $('open-cal').onclick = openCal;
  $('close-cal').onclick = closeCal;
  $('cal-prev').onclick = () => turnMonth(-1);
  $('cal-next').onclick = () => turnMonth(1);
  $('cal-grid').onclick = e => {
    const b = e.target.closest('[data-cal]'); if (!b || b.disabled) return;
    pickDate(b.dataset.cal); closeCal(); revealSelectedDay();
  };
  modal.onclick = e => { if (e.target === modal) closeCal(); };
  modal.addEventListener('keydown', e => {
    if (e.key === 'Escape') return closeCal();
    if (e.key !== 'Tab') return;
    const f = Array.from(modal.querySelectorAll('button:not(:disabled)'));
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length-1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length-1]) { e.preventDefault(); f[0].focus(); }
  });

  /* ---------- LIVE TICKET + 3D SYNC ---------- */
  function flash(el, cls = 'flash') { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function chosenDoctor() {
    const id = state.doctorId !== 'any' ? state.doctorId : state.slot && state.slot.doctorId;
    return DOCTORS.find(d => d.id === id) || null;
  }
  function renderTicket() {
    const s = service(), doc = chosenDoctor(), date = dateOf(state.dateKey), price = `${s.price} ر.س`;
    const done = state.slot ? 4 : 3;
    $('t-progress').textContent = `اكتمل ${done} من 4`;
    $('t-bar').style.width = `${done * 25}%`;
    $('t-icon').textContent = s.icon;
    $('t-service').textContent = s.name;
    $('t-duration').textContent = `مدة الجلسة: ${s.duration}`;
    $('t-avatar').innerHTML = doc ? avatarHTML(doc) : '<span class="ms">bolt</span>';
    guardImages($('t-avatar'));
    $('t-doctor').textContent = doc ? doc.name : 'أي طبيب متاح (أقرب موعد)';
    $('t-doctor-sub').textContent = doc ? doc.title : 'يتحدد حسب الوقت المختار';
    $('t-date').textContent = shortDate(date);
    $('t-time-row').classList.toggle('waiting', !state.slot);
    $('t-time-row').classList.toggle('set', !!state.slot);
    $('t-time').textContent = state.slot ? state.slot.time : 'لم يُحدد بعد';
    $('t-price').textContent = price;

    const ready = !!state.slot && !state.submitting;
    const label = state.submitting ? 'جارٍ إرسال الطلب…' : state.step === 2 ? 'إرسال طلب الحجز' : state.slot ? 'متابعة لإدخال البيانات' : 'اختر الوقت للمتابعة';
    $('cta-label').textContent = label;
    $('cta-icon').textContent = state.submitting ? 'progress_activity' : 'arrow_back';
    $('cta-icon').classList.toggle('spin', state.submitting);
    [$('cta'), $('m-cta')].forEach(b => { b.disabled = !ready; b.classList.toggle('busy', state.submitting); });
    $('m-label').textContent = state.submitting ? 'جارٍ الإرسال…' : state.step === 2 ? 'إرسال الطلب' : state.slot ? 'متابعة' : 'اختر وقتاً';
    $('m-price').textContent = price;
    $('m-status').textContent = state.slot ? `${shortDate(date)}، ${state.slot.time}` : 'اختر الوقت للمتابعة';
    $('m-service').textContent = s.name;

    $('fb-month').textContent = MONTHS[date.getMonth()];
    $('fb-day').textContent = date.getDate();
    $('fb-weekday').textContent = DAYS[date.getDay()];
    $('stage').setAttribute('aria-label', `عرض ثلاثي الأبعاد: ${s.name}، ${shortDate(date)}${state.slot ? '، ' + state.slot.time : ''}`);
    if (window.Stage3D) {
      Stage3D.setService(s.id);
      Stage3D.setDate({ day:String(date.getDate()), weekday:DAYS[date.getDay()], month:MONTHS[date.getMonth()] });
      Stage3D.setTime(state.slot ? clockOf(state.slot.time) : null);
    }
  }

  /* pointer tilt on the ticket (mouse only) */
  const aside = $('aside'), ticket = $('ticket');
  aside.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (e.target.closest('.cta')) return; // hold still while aiming at the button
    const r = aside.getBoundingClientRect();
    ticket.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 9}deg`);
    ticket.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - .5) * -6}deg`);
  });
  aside.addEventListener('pointerleave', () => { ticket.style.removeProperty('--rx'); ticket.style.removeProperty('--ry'); });

  /* ---------- STEPS ---------- */
  function setStep(n) {
    const from = state.step; state.step = n; document.body.dataset.step = n; feedback(''); openDD(false);
    [1,2,3].forEach(i => {
      const el = $(`stepper-${i}`);
      el.dataset.state = i === n ? 'active' : i < n ? 'done' : 'idle';
      if (i === n) el.setAttribute('aria-current','step'); else el.removeAttribute('aria-current');
    });
    $('line-1').classList.toggle('on', n >= 2); $('line-2').classList.toggle('on', n >= 3);
    show($('main-stage'), n < 3); show($('step-1'), n === 1); show($('step-2'), n === 2);
    show($('step-3'), n === 3); show($('mbar'), n < 3);
    $('step-1').classList.toggle('returning', n === 1 && from === 2);
    renderTicket();
    window.scrollTo({ top:0 });
  }

  function validate() {
    const checks = [
      ['p-name','err-name', v => v.trim().length >= 3],
      ['p-phone','err-phone', v => /^(05\d{8}|(\+?966)?5\d{8}|01\d{9})$/.test(v.replace(/\s+/g,''))],
      ['p-email','err-email', v => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())]
    ];
    let first = null;
    checks.forEach(([id, err, ok]) => {
      const good = ok($(id).value);
      $(id).setAttribute('aria-invalid', !good); show($(err), !good);
      if (!good && !first) first = $(id);
    });
    if (first) { feedback('راجع الحقول المحددة أدناه ثم أعد الإرسال.'); first.focus(); }
    return !first;
  }

  /* Integration point for WF-07. This demo simulates the HTTP 202 response. */
  function submitBooking() {
    return new Promise(res => setTimeout(() => res({ status:'PENDING_CALENDAR_SYNC', reference:'DEMO-2048' }), 1200));
  }

  function renderResult(res) {
    const s = service(), doc = chosenDoctor();
    const pending = res.status !== 'CONFIRMED';
    $('step-3').dataset.status = res.status;
    $('r-icon').textContent = pending ? 'hourglass_top' : 'check';
    $('r-title').textContent = pending ? 'استلمنا طلبك، والموعد بانتظار المزامنة' : 'تم تأكيد موعدك';
    $('r-text').textContent = pending
      ? 'لم يتأكد الموعد بعد. نزامنه الآن مع تقويم العيادة، ويمكنك متابعة حالته من صفحة مواعيدي.'
      : 'تمت مزامنة الموعد مع تقويم العيادة. يمكنك مراجعته من صفحة مواعيدي.';
    $('track-sync').className = pending ? 'now' : 'done';
    $('track-done').className = pending ? '' : 'done';
    show($('r-ref-wrap'), !!res.reference);
    $('r-code').textContent = res.reference || '';
    $('r-visit').textContent = state.visit;
    $('r-patient').textContent = $('p-name').value.trim();
    $('r-insurance').textContent = $('p-insurance').value;
    $('r-service').textContent = s.name;
    $('r-doctor').textContent = doc ? doc.name : '—';
    $('r-date').textContent = fullDate(dateOf(state.dateKey));
    $('r-time').textContent = `${state.slot.time}، ${s.duration}`;
    $('r-price').textContent = `${s.price} ر.س`;
  }

  async function primary() {
    if (state.submitting) return;
    if (state.step === 1) { if (state.slot) setStep(2); return; }
    if (!validate()) return;
    // re-check availability right before sending
    if (!slotsFor(state.dateKey, state.serviceId, state.doctorId).some(s => s.id === state.slot.id)) {
      state.slot = null; fitSelection(); setStep(1); renderAll();
      feedback('هذا الوقت لم يعد متاحاً. اختر وقتاً آخر.'); return;
    }
    state.submitting = true; $('back').disabled = true; renderTicket();
    try {
      const res = await submitBooking();
      renderResult(res); state.submitting = false; setStep(3); $('r-title').focus({ preventScroll:true });
    } catch (err) {
      state.submitting = false; renderTicket();
      feedback('تعذر إرسال الطلب. تحقق من اتصالك ثم حاول مرة أخرى.');
    } finally { state.submitting = false; $('back').disabled = false; }
  }
  $('cta').onclick = primary; $('m-cta').onclick = primary;
  $('patient-form').addEventListener('submit', e => { e.preventDefault(); primary(); });
  $('back').onclick = () => setStep(1);
  all('[data-goto]').forEach(b => b.onclick = () => {
    const n = +b.dataset.goto;
    if (state.step === 3 || state.submitting) return;
    if (n === 1 && state.step === 2) setStep(1);
    if (n === 2 && state.step === 1) { if (state.slot) setStep(2); else feedback('اختر وقتاً متاحاً أولاً للانتقال إلى بياناتك.'); }
  });

  function setVisit(v) { state.visit = v; all('.visit').forEach(b => b.setAttribute('aria-pressed', b.dataset.visit === v)); }
  all('.visit').forEach(b => b.onclick = () => setVisit(b.dataset.visit));

  $('copy-code-btn').onclick = () => {
    const code = $('r-code').textContent;
    const done = ok => { $('copy-label').textContent = ok ? 'تم النسخ' : 'تعذر النسخ'; setTimeout(() => $('copy-label').textContent = 'نسخ', 1800); };
    const legacy = () => {
      const t = document.createElement('textarea'); t.value = code; t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); done(ok);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => done(true), legacy); else legacy();
  };
  $('print').onclick = () => window.print();
  $('again').onclick = () => {
    state.slot = null; $('patient-form').reset(); setVisit('كشف جديد');
    all('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
    fitSelection(); setStep(1); renderAll();
  };

  function prefillAuthUser() {
    const u = window.__ACTIVE_USER__;
    if (!u) return;
    const nameInp = $('p-name');
    const phoneInp = $('p-phone');
    const emailInp = $('p-email');
    if (nameInp && !nameInp.value && u.fullName) nameInp.value = u.fullName;
    if (phoneInp && !phoneInp.value && u.phone) phoneInp.value = u.phone;
    if (emailInp && !emailInp.value && u.email) emailInp.value = u.email;
  }

  function renderAll() { renderService(); renderDoctors(); renderStrip(); renderSlots(); renderTicket(); prefillAuthUser(); }

  state.dateKey = firstOpenDate();
  fitSelection(); renderAll(); setStep(1); revealSelectedDay(); prefillAuthUser();
})();
