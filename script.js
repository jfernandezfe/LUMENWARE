function showTime() {
  const el = document.getElementById("currentTime");
  if (!el) return;

  const nowChile = new Date().toLocaleString("es-CL", {
    timeZone: "America/Santiago",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  el.innerHTML = "Hora actual en Chile: " + nowChile;
}
showTime();
setInterval(showTime, 1000);

(function initHeroCrystalScene() {
  const hero = document.querySelector(".hero");
  const layer = document.getElementById("heroGlass");
  if (!hero || !layer) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const isMobile = window.matchMedia("(max-width: 900px)").matches;
  const targetFrameMs = isMobile ? 50 : 33;
  let lastDraw = 0;
  let isVisible = true;

  layer.innerHTML = "";

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  canvas.style.pointerEvents = "none";
  layer.appendChild(canvas);

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.75);
  let w = 0;
  let h = 0;
  let raf = null;

  function resize() {
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  const FOV = 760;
  const CAM_Z = 520;
  const TAU = Math.PI * 2;
  const cycleMs = 40000;

  const centerPos = () => ({ x: w * 0.68, y: h * 0.52 });

  function rotX(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
  }
  function rotY(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
  }
  function rotZ(p, a) {
    const c = Math.cos(a), s = Math.sin(a);
    return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
  }

  function project(p) {
    const z = p.z + CAM_Z;
    const s = FOV / Math.max(0.25, z);
    const c = centerPos();
    return { x: p.x * s + c.x, y: p.y * s + c.y };
  }

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInOutCubic(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function hash(i) {
    const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function createSphereFragments(count) {
    const frags = [];
    const sphereR = Math.min(w, h) * 0.105;

    for (let i = 0; i < count; i++) {
      const u = hash(i + 101);
      const v = hash(i + 203);
      const theta = TAU * u;
      const phi = Math.acos(2 * v - 1);

      // Keep each destination on a 3D sphere instead of flattening it to the canvas.
      const tx = Math.sin(phi) * Math.cos(theta) * sphereR;
      const ty = Math.cos(phi) * sphereR;
      const tz = Math.sin(phi) * Math.sin(theta) * sphereR;

      const side = Math.floor(hash(i + 71) * 4);
      const spread = Math.min(w, h) * (0.18 + hash(i + 99) * 0.16);
      let sx = tx;
      let sy = ty;
      let sz = tz + (hash(i + 109) - 0.5) * spread;

      if (side === 0) { sx -= spread; sy += (hash(i + 5) - 0.5) * spread; }
      if (side === 1) { sx += spread; sy += (hash(i + 7) - 0.5) * spread; }
      if (side === 2) { sx += (hash(i + 13) - 0.5) * spread; sy -= spread; }
      if (side === 3) { sx += (hash(i + 17) - 0.5) * spread; sy += spread; }

      const size = 3.5 + hash(i + 31) * 7;
      const rot = hash(i + 41) * TAU;
      const sides = 3 + Math.floor(hash(i + 61) * 3);

      frags.push({
        sx, sy, sz,
        tx, ty, tz,
        size, rot, sides,
        delay: hash(i + 19) * 0.5
      });
    }
    return frags;
  }

  function drawPoly(x, y, r, sides, rot, fillA, edgeA) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * TAU;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = `hsla(192, 95%, 78%, ${fillA})`;
    ctx.fill();
    ctx.strokeStyle = `hsla(192, 100%, 86%, ${edgeA})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawSphereShell(radius, alpha, now, rx, ry, rz) {
    const pulse = 1 + Math.sin(now * 0.0025) * 0.025;
    const r = radius * pulse;
    const steps = isMobile ? 36 : 54;
    const latitudeCount = isMobile ? 5 : 7;
    const longitudeCount = isMobile ? 8 : 12;

    function transformPoint(point) {
      let transformed = rotX(point, rx);
      transformed = rotY(transformed, ry);
      return rotZ(transformed, rz);
    }

    function drawGridLine(pointAt, lineAlpha) {
      let previous = transformPoint(pointAt(0));

      for (let i = 1; i <= steps; i++) {
        const current = transformPoint(pointAt((i / steps) * TAU));
        const from = project(previous);
        const to = project(current);
        const averageZ = (previous.z + current.z) * 0.5;
        const depthAlpha = averageZ < 0 ? 0.22 : 0.72;

        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.strokeStyle = `hsla(192, 100%, 84%, ${lineAlpha * depthAlpha * alpha})`;
        ctx.lineWidth = averageZ < 0 ? 0.65 : 1;
        ctx.stroke();

        previous = current;
      }
    }

    // Parallels and meridians form a rotating wireframe globe.
    for (let i = 1; i <= latitudeCount; i++) {
      const latitude = -Math.PI / 2 + (i / (latitudeCount + 1)) * Math.PI;
      const ringRadius = Math.cos(latitude) * r;
      const y = Math.sin(latitude) * r;
      drawGridLine(
        (angle) => ({ x: Math.cos(angle) * ringRadius, y, z: Math.sin(angle) * ringRadius }),
        0.42
      );
    }

    for (let i = 0; i < longitudeCount; i++) {
      const longitude = (i / longitudeCount) * TAU;
      drawGridLine(
        (angle) => ({
          x: Math.cos(angle) * Math.cos(longitude) * r,
          y: Math.sin(angle) * r,
          z: Math.cos(angle) * Math.sin(longitude) * r
        }),
        0.48
      );
    }
  }

  const pyVertices = [
    { x: -1, y: 1, z: -1 }, { x: 1, y: 1, z: -1 },
    { x: 1, y: 1, z: 1 }, { x: -1, y: 1, z: 1 },
    { x: 0, y: -1.3, z: 0 }
  ];
  const pyFaces = [
    [0, 1, 2, 3],
    [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]
  ];
  const pyEdges = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [0, 4], [1, 4], [2, 4], [3, 4]
  ];

  function sampleFacePoint(face, i) {
    if (face.length === 4) {
      const u = hash(i + 401);
      const v = hash(i + 503);
      const a = pyVertices[face[0]], b = pyVertices[face[1]], c = pyVertices[face[2]], d = pyVertices[face[3]];
      return {
        x: a.x * (1 - u) * (1 - v) + b.x * u * (1 - v) + c.x * u * v + d.x * (1 - u) * v,
        y: a.y * (1 - u) * (1 - v) + b.y * u * (1 - v) + c.y * u * v + d.y * (1 - u) * v,
        z: a.z * (1 - u) * (1 - v) + b.z * u * (1 - v) + c.z * u * v + d.z * (1 - u) * v
      };
    }
    const a = pyVertices[face[0]], b = pyVertices[face[1]], c = pyVertices[face[2]];
    let u = hash(i + 607), v = hash(i + 701);
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    return {
      x: a.x + (b.x - a.x) * u + (c.x - a.x) * v,
      y: a.y + (b.y - a.y) * u + (c.y - a.y) * v,
      z: a.z + (b.z - a.z) * u + (c.z - a.z) * v
    };
  }

  function createPyramidFragments(count) {
    const frags = [];
    const targetScale = Math.min(Math.min(w, h) * 0.1, 88);

    for (let i = 0; i < count; i++) {
      const faceIdx = i % pyFaces.length;
      const local3d = sampleFacePoint(pyFaces[faceIdx], i);
      const tx = local3d.x * targetScale;
      const ty = local3d.y * targetScale;
      const tz = local3d.z * targetScale;

      const side = Math.floor(hash(i + 811) * 4);
      const spread = Math.min(w, h) * (0.15 + hash(i + 877) * 0.12);
      let sx = tx, sy = ty, sz = tz;
      if (side === 0) { sx -= spread; sy += (hash(i + 13) - 0.5) * spread; }
      if (side === 1) { sx += spread; sy += (hash(i + 17) - 0.5) * spread; }
      if (side === 2) { sx += (hash(i + 23) - 0.5) * spread; sy -= spread; }
      if (side === 3) { sx += (hash(i + 29) - 0.5) * spread; sy += spread; }

      frags.push({
        sx, sy, sz,
        tx, ty, tz,
        size: 2.8 + hash(i + 919) * 5.6,
        sides: 3 + Math.floor(hash(i + 997) * 2),
        rot: hash(i + 1061) * TAU,
        delay: hash(i + 1117) * 0.45
      });
    }
    return frags;
  }

  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  const invGoldenRatio = 1 / goldenRatio;
  const dodecaVertices = [];

  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) dodecaVertices.push({ x, y, z });
    }
  }
  for (const y of [-invGoldenRatio, invGoldenRatio]) {
    for (const z of [-goldenRatio, goldenRatio]) dodecaVertices.push({ x: 0, y, z });
  }
  for (const x of [-invGoldenRatio, invGoldenRatio]) {
    for (const y of [-goldenRatio, goldenRatio]) dodecaVertices.push({ x, y, z: 0 });
  }
  for (const x of [-goldenRatio, goldenRatio]) {
    for (const z of [-invGoldenRatio, invGoldenRatio]) dodecaVertices.push({ x, y: 0, z });
  }

  const dodecaEdges = [];
  for (let i = 0; i < dodecaVertices.length; i++) {
    for (let j = i + 1; j < dodecaVertices.length; j++) {
      const a = dodecaVertices[i];
      const b = dodecaVertices[j];
      const distance = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
      if (Math.abs(distance - 2 * invGoldenRatio) < 0.01) dodecaEdges.push([i, j]);
    }
  }

  function createDodecaFragments(count) {
    const frags = [];
    const targetScale = Math.min(Math.min(w, h) * 0.072, 64);

    for (let i = 0; i < count; i++) {
      const [fromIndex, toIndex] = dodecaEdges[i % dodecaEdges.length];
      const from = dodecaVertices[fromIndex];
      const to = dodecaVertices[toIndex];
      const edgePosition = hash(i + 1901);
      const tx = (from.x + (to.x - from.x) * edgePosition) * targetScale;
      const ty = (from.y + (to.y - from.y) * edgePosition) * targetScale;
      const tz = (from.z + (to.z - from.z) * edgePosition) * targetScale;
      const spread = Math.min(w, h) * (0.16 + hash(i + 1931) * 0.14);
      const angle = hash(i + 1973) * TAU;

      frags.push({
        sx: tx + Math.cos(angle) * spread,
        sy: ty + Math.sin(angle) * spread,
        sz: tz + (hash(i + 1999) - 0.5) * spread,
        tx, ty, tz,
        size: 2.8 + hash(i + 2017) * 5.6,
        sides: 3 + Math.floor(hash(i + 2053) * 3),
        rot: hash(i + 2081) * TAU,
        delay: hash(i + 2111) * 0.42
      });
    }
    return frags;
  }

  function drawTechPhase(progress, alpha) {
    const c = centerPos();
    const panelW = Math.min(w * 0.36, 320);
    const panelH = Math.min(h * 0.26, 180);
    const left = c.x - panelW / 2;
    const top = c.y - panelH / 2;

    const p = easeOutCubic(progress);
    const linesX = isMobile ? 6 : 10;
    const linesY = isMobile ? 4 : 6;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const frameDraw = Math.min(1, p / 0.28);
    const per = (panelW * 2 + panelH * 2) * frameDraw;
    let rem = per;

    function segment(x1, y1, x2, y2) {
      const len = Math.hypot(x2 - x1, y2 - y1);
      if (rem <= 0) return;
      const d = Math.min(rem, len);
      const t = d / len;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
      rem -= d;
    }

    ctx.beginPath();
    segment(left, top, left + panelW, top);
    segment(left + panelW, top, left + panelW, top + panelH);
    segment(left + panelW, top + panelH, left, top + panelH);
    segment(left, top + panelH, left, top);

    ctx.strokeStyle = `hsla(191, 100%, 76%, ${0.8 * alpha})`;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const gridStart = 0.16;
    if (p > gridStart) {
      const gp = Math.min(1, (p - gridStart) / 0.38);
      const gx = Math.floor(linesX * gp);
      const gy = Math.floor(linesY * gp);

      ctx.strokeStyle = `hsla(191, 100%, 80%, ${0.35 * alpha})`;
      ctx.lineWidth = 1;

      ctx.beginPath();
      for (let i = 1; i <= gx; i++) {
        const x = left + (i / (linesX + 1)) * panelW;
        ctx.moveTo(x, top + 8);
        ctx.lineTo(x, top + panelH - 8);
      }
      for (let i = 1; i <= gy; i++) {
        const y = top + (i / (linesY + 1)) * panelH;
        ctx.moveTo(left + 8, y);
        ctx.lineTo(left + panelW - 8, y);
      }
      ctx.stroke();
    }

    if (p > 0.24) {
      const cp = Math.min(1, (p - 0.24) / 0.62);
      const barsCount = isMobile ? 6 : 8;
      const baseY = top + panelH * 0.84;
      const chartH = panelH * 0.6;
      const padX = panelW * 0.08;
      const usableW = panelW - padX * 2;
      const gap = usableW * 0.03;
      const barW = (usableW - gap * (barsCount - 1)) / barsCount;

      for (let i = 0; i < barsCount; i++) {
        const trend = (i + 1) / barsCount;
        const noise = (hash(i + 1701) - 0.5) * 0.06;
        const targetBarH = Math.max(6, (trend + noise) * chartH);

        const revealStart = i / barsCount * 0.86;
        const revealSpan = 0.26;
        const localRaw = (cp - revealStart) / revealSpan;
        const local = Math.max(0, Math.min(1, localRaw));
        const grow = easeInOutCubic(local);

        if (grow <= 0) continue;

        const hBar = targetBarH * grow;
        const x = left + padX + i * (barW + gap);
        const y = baseY - hBar;

        ctx.fillStyle = `hsla(186, 100%, 72%, ${0.22 * alpha * (0.4 + 0.6 * grow)})`;
        ctx.fillRect(x, y, barW, hBar);

        ctx.strokeStyle = `hsla(186, 100%, 78%, ${0.92 * alpha * (0.45 + 0.55 * grow)})`;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 0.5, y + 0.5, Math.max(0, barW - 1), Math.max(0, hBar - 1));
      }
    }

    ctx.restore();
  }

  let fragments = createSphereFragments(isMobile ? 38 : 64);
  let pyramidFragments = createPyramidFragments(isMobile ? 34 : 56);
  let dodecaFragments = createDodecaFragments(isMobile ? 42 : 72);

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (!isVisible || now - lastDraw < targetFrameMs) return;
    lastDraw = now;

    ctx.clearRect(0, 0, w, h);

    const t = (now % cycleMs) / cycleMs;

    const inPyramid = t <= 0.24;
    const inSphere = t >= 0.22 && t <= 0.49;
    const inTech = t >= 0.47 && t <= 0.73;
    const inDodeca = t >= 0.71;

    if (inSphere) {
      const p = (t - 0.22) / (0.49 - 0.22);
      const fadeIn = Math.min(1, p / 0.2);
      const fadeOut = p < 0.92 ? 1 : 1 - (p - 0.92) / 0.08;
      const phaseAlpha = Math.max(0, Math.min(1, fadeIn * fadeOut));

      const sphereR = Math.min(w, h) * 0.105;
      const rx = -0.18 + Math.sin(now * 0.0002) * 0.16;
      const ry = (now * 0.00028) % TAU;
      const rz = Math.sin(now * 0.00013) * 0.1;
      const renderedFragments = [];

      for (let i = 0; i < fragments.length; i++) {
        const f = fragments[i];
        const local = Math.max(0, Math.min(1, (p - f.delay) / (1 - f.delay)));
        const e = easeOutCubic(local);

        let p3 = {
          x: f.sx + (f.tx - f.sx) * e,
          y: f.sy + (f.ty - f.sy) * e,
          z: f.sz + (f.tz - f.sz) * e
        };
        p3 = rotX(p3, rx);
        p3 = rotY(p3, ry);
        p3 = rotZ(p3, rz);

        const p2 = project(p3);
        const depth = Math.max(0.55, Math.min(1.35, CAM_Z / (p3.z + CAM_Z)));
        renderedFragments.push({ f, e, p2, depth, z: p3.z });
      }

      // Draw distant particles first so nearer fragments correctly overlap them.
      renderedFragments.sort((a, b) => b.z - a.z);
      for (const item of renderedFragments) {
        const { f, e, p2, depth } = item;
        const r = f.size * (0.72 + 0.28 * e) * depth;
        const rot = f.rot + (1 - e) * 1.2 + ry * 0.35;
        const glow = (0.08 + 0.16 * e) * (0.75 + 0.25 * depth);
        drawPoly(p2.x, p2.y, r, f.sides, rot, glow * phaseAlpha, (0.22 + 0.34 * e) * phaseAlpha);
      }

      drawSphereShell(sphereR, phaseAlpha, now, rx, ry, rz);
    }

    if (inPyramid) {
      const p = t / 0.24;
      const fadeIn = Math.min(1, p / 0.22);
      const fadeOut = p < 0.95 ? 1 : 1 - (p - 0.95) / 0.05;
      const phaseAlpha = Math.max(0, Math.min(1, fadeIn * fadeOut));

      const scale = Math.min(Math.min(w, h) * 0.1, 88);
      const rx = -0.22 + Math.sin(now * 0.00016) * 0.03;
      const ry = (now * 0.00012) % TAU;
      const rz = Math.sin(now * 0.00009) * 0.02;

      const worldPts = pyVertices.map((v) => {
        let p3 = { x: v.x * scale, y: v.y * scale, z: v.z * scale };
        p3 = rotX(p3, rx);
        p3 = rotY(p3, ry);
        p3 = rotZ(p3, rz);
        return p3;
      });
      const pts = worldPts.map(project);

      for (let i = 0; i < pyramidFragments.length; i++) {
        const f = pyramidFragments[i];
        const local = Math.max(0, Math.min(1, (p - f.delay) / (1 - f.delay)));
        const e = easeOutCubic(local);

        let sp = { x: f.sx, y: f.sy, z: f.sz };
        let tp = { x: f.tx, y: f.ty, z: f.tz };

        sp = rotX(sp, rx); sp = rotY(sp, ry); sp = rotZ(sp, rz);
        tp = rotX(tp, rx); tp = rotY(tp, ry); tp = rotZ(tp, rz);

        const s2 = project(sp);
        const t2 = project(tp);

        const x = s2.x + (t2.x - s2.x) * e;
        const y = s2.y + (t2.y - s2.y) * e;
        const r = f.size * (0.72 + 0.3 * e);
        const rot = f.rot + (1 - e) * 1.1;

        drawPoly(x, y, r, f.sides, rot, (0.08 + 0.15 * e) * phaseAlpha, (0.18 + 0.3 * e) * phaseAlpha);
      }

      const edgeLight = p < 0.45 ? 0 : Math.min(1, (p - 0.45) / 0.35);
      ctx.beginPath();
      for (let i = 0; i < pyEdges.length; i++) {
        const [a, b] = pyEdges[i];
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
      }
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `hsla(191, 100%, 87%, ${0.7 * edgeLight * phaseAlpha})`;
      ctx.stroke();
    }

    if (inTech) {
      const techT = Math.min(1, (t - 0.47) / 0.24);
      const fadeIn = Math.min(1, (t - 0.47) / 0.04);
      const fadeOut = t < 0.71 ? 1 : 1 - (t - 0.71) / 0.02;
      const alpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
      drawTechPhase(techT, alpha);
    }

    if (inDodeca) {
      const p = (t - 0.71) / 0.29;
      const fadeIn = Math.min(1, p / 0.16);
      const fadeOut = p < 0.93 ? 1 : 1 - (p - 0.93) / 0.07;
      const phaseAlpha = Math.max(0, Math.min(1, fadeIn * fadeOut));
      const scale = Math.min(Math.min(w, h) * 0.072, 64);
      const rx = -0.28 + Math.sin(now * 0.00017) * 0.12;
      const ry = (now * 0.0002) % TAU;
      const rz = Math.sin(now * 0.00011) * 0.14;
      const worldPts = dodecaVertices.map((vertex) => {
        let point = { x: vertex.x * scale, y: vertex.y * scale, z: vertex.z * scale };
        point = rotX(point, rx);
        point = rotY(point, ry);
        return rotZ(point, rz);
      });
      const screenPts = worldPts.map(project);
      const renderedFragments = [];

      for (const f of dodecaFragments) {
        const local = Math.max(0, Math.min(1, (p - f.delay) / (1 - f.delay)));
        const e = easeOutCubic(local);
        let point = {
          x: f.sx + (f.tx - f.sx) * e,
          y: f.sy + (f.ty - f.sy) * e,
          z: f.sz + (f.tz - f.sz) * e
        };
        point = rotX(point, rx);
        point = rotY(point, ry);
        point = rotZ(point, rz);
        const depth = Math.max(0.55, Math.min(1.35, CAM_Z / (point.z + CAM_Z)));
        renderedFragments.push({ f, e, point, point2d: project(point), depth });
      }

      renderedFragments.sort((a, b) => b.point.z - a.point.z);
      for (const item of renderedFragments) {
        const radius = item.f.size * (0.72 + 0.3 * item.e) * item.depth;
        drawPoly(
          item.point2d.x,
          item.point2d.y,
          radius,
          item.f.sides,
          item.f.rot + ry * 0.3,
          (0.08 + 0.16 * item.e) * phaseAlpha,
          (0.2 + 0.34 * item.e) * phaseAlpha
        );
      }

      const edgeLight = p < 0.38 ? 0 : Math.min(1, (p - 0.38) / 0.3);
      ctx.beginPath();
      for (const [a, b] of dodecaEdges) {
        ctx.moveTo(screenPts[a].x, screenPts[a].y);
        ctx.lineTo(screenPts[b].x, screenPts[b].y);
      }
      ctx.lineWidth = 1.15;
      ctx.strokeStyle = `hsla(191, 100%, 87%, ${0.72 * edgeLight * phaseAlpha})`;
      ctx.stroke();
    }

    if (t < 0.02) {
      fragments = createSphereFragments(isMobile ? 38 : 64);
      pyramidFragments = createPyramidFragments(isMobile ? 34 : 56);
      dodecaFragments = createDodecaFragments(isMobile ? 42 : 72);
    }
  }

  const io = new IntersectionObserver((entries) => {
    isVisible = entries[0]?.isIntersecting ?? true;
  }, { threshold: 0.05 });
  io.observe(hero);

  document.addEventListener("visibilitychange", () => {
    isVisible = !document.hidden;
  });

  raf = requestAnimationFrame(tick);

  window.addEventListener("resize", () => {
    resize();
    fragments = createSphereFragments(isMobile ? 38 : 64);
    pyramidFragments = createPyramidFragments(isMobile ? 34 : 56);
    dodecaFragments = createDodecaFragments(isMobile ? 42 : 72);
  });

  window.addEventListener("beforeunload", () => {
    if (raf) cancelAnimationFrame(raf);
    io.disconnect();
  });
})();

(function initCtaAuroraBackground() {
  const cta = document.querySelector(".cta");
  if (!cta) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const isMobile = window.matchMedia("(max-width: 900px)").matches;
  const targetFrameMs = isMobile ? 66 : 40;
  let lastDraw = 0;
  let isIntersecting = false;
  let isVisible = false;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.position = "absolute";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "1";
  cta.appendChild(canvas);

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5);
  let w = 0;
  let h = 0;
  let raf = null;

  function resize() {
    w = cta.clientWidth;
    h = cta.clientHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  function drawBand(now, yBase, amp, speed, phase, colorA, colorB, alpha) {
    const t = now * speed + phase;
    const grad = ctx.createLinearGradient(0, yBase - amp, 0, yBase + amp);
    grad.addColorStop(0, colorA);
    grad.addColorStop(1, colorB);

    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) {
      const y =
        yBase +
        Math.sin(x * 0.008 + t) * amp * 0.6 +
        Math.sin(x * 0.0035 - t * 1.4) * amp * 0.4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    raf = requestAnimationFrame(draw);
    if (!isVisible || now - lastDraw < targetFrameMs) return;
    lastDraw = now;

    ctx.clearRect(0, 0, w, h);

    drawBand(
      now,
      h * 0.62,
      isMobile ? 22 : 32,
      0.0012,
      0,
      "rgba(0, 210, 255, 0.18)",
      "rgba(0, 210, 255, 0.02)",
      0.85
    );

    drawBand(
      now,
      h * 0.72,
      isMobile ? 26 : 38,
      0.0009,
      1.8,
      "rgba(58, 123, 213, 0.2)",
      "rgba(58, 123, 213, 0.03)",
      0.7
    );

    drawBand(
      now,
      h * 0.82,
      isMobile ? 18 : 28,
      0.0014,
      3.2,
      "rgba(126, 231, 255, 0.14)",
      "rgba(126, 231, 255, 0.01)",
      0.6
    );
  }

  const io = new IntersectionObserver((entries) => {
    isIntersecting = entries[0]?.isIntersecting ?? false;
    isVisible = isIntersecting && !document.hidden;
  }, { threshold: 0.08 });
  io.observe(cta);

  document.addEventListener("visibilitychange", () => {
    isVisible = isIntersecting && !document.hidden;
  });

  raf = requestAnimationFrame(draw);

  window.addEventListener("resize", resize);
  window.addEventListener("beforeunload", () => {
    if (raf) cancelAnimationFrame(raf);
    io.disconnect();
  });
})();

const navToggle = document.getElementById("navToggle");
const mainNav = document.getElementById("mainNav");
const navAnchors = mainNav ? mainNav.querySelectorAll("a") : [];

if (navToggle && mainNav) {
  navToggle.addEventListener("click", function () {
    const isOpen = mainNav.classList.toggle("open");
    navToggle.classList.toggle("is-open", isOpen);
    navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    navToggle.setAttribute("aria-label", isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación");
  });

  navAnchors.forEach((a) => {
    a.addEventListener("click", function () {
      if (window.innerWidth <= 900) {
        mainNav.classList.remove("open");
        navToggle.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Abrir menú de navegación");
      }
    });
  });
}

const EMAILJS_PUBLIC_KEY = "lumencreativa33";
const EMAILJS_SERVICE_ID = "service_6e4knp8";
const EMAILJS_TEMPLATE_ID = "contact_us";

const form = document.getElementById("contactForm");
const statusText = document.getElementById("formStatus");

const configReady =
  EMAILJS_PUBLIC_KEY.trim() !== "" &&
  EMAILJS_SERVICE_ID.trim() !== "" &&
  EMAILJS_TEMPLATE_ID.trim() !== "";

if (window.emailjs && configReady) {
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

if (form) {
  form.addEventListener("submit", async function (e) {
    e.preventDefault();

    const nombre = form.elements.nombre.value.trim();
    const correo = form.elements.correo.value.trim();
    const mensaje = form.elements.mensaje.value.trim();

    if (!nombre || !correo || !mensaje) {
      statusText.textContent = "Por favor, completa todos los campos.";
      return;
    }

    if (!configReady) {
      statusText.textContent = "Falta configurar EmailJS.";
      return;
    }

    if (!window.emailjs) {
      statusText.textContent = "El servicio de correo no está disponible. Inténtalo de nuevo más tarde.";
      return;
    }

    statusText.textContent = "Enviando solicitud...";

    try {
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
        from_name: nombre,
        from_email: correo,
        message: mensaje,
        to_email: "j.fernandezfe3@gmail.com"
      });

      statusText.textContent = "Mensaje enviado correctamente. ¡Gracias!";
      form.reset();
    } catch (error) {
      const detail = error?.text || error?.message || "Error desconocido";
      statusText.textContent = "No se pudo enviar: " + detail;
      console.error("EmailJS error:", error);
    }
  });
}