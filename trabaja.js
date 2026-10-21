const workForm = document.getElementById("workForm");
const postCv = document.getElementById("postCv");
const fileName = document.getElementById("fileName");
const workStatus = document.getElementById("workStatus");

if (postCv && fileName) {
  postCv.addEventListener("change", function () {
    fileName.textContent = postCv.files && postCv.files[0]
      ? "Archivo seleccionado: " + postCv.files[0].name
      : "Ningún archivo seleccionado";
  });
}

if (workForm) {
  workForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const nombre = document.getElementById("postNombre").value.trim();
    const correo = document.getElementById("postCorreo").value.trim();
    const servicio = document.getElementById("postServicio").value.trim();
    const mensaje = document.getElementById("postMensaje").value.trim();

    if (!nombre || !correo || !servicio || !mensaje) {
      workStatus.textContent = "Por favor, completa todos los campos obligatorios.";
      return;
    }

    workStatus.textContent = "Postulación enviada correctamente. Te contactaremos pronto.";
    workForm.reset();
    if (fileName) fileName.textContent = "Ningún archivo seleccionado";
  });
}

(function initCtaAuroraBackground() {
  const cta = document.querySelector(".cta");
  if (!cta) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const isMobile = window.matchMedia("(max-width: 900px)").matches;
  const targetFrameMs = isMobile ? 66 : 40;
  let lastDraw = 0;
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
    isVisible = entries[0]?.isIntersecting ?? false;
  }, { threshold: 0.08 });
  io.observe(cta);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) isVisible = false;
  });

  raf = requestAnimationFrame(draw);

  window.addEventListener("resize", resize);
  window.addEventListener("beforeunload", () => {
    if (raf) cancelAnimationFrame(raf);
    io.disconnect();
  });
})();