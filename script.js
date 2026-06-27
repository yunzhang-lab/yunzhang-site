const canvas = document.querySelector("#yunzhang-field");
const ctx = canvas.getContext("2d");

const state = {
  width: 0,
  height: 0,
  ratio: Math.min(window.devicePixelRatio || 1, 2),
  particles: [],
  time: 0,
  mouse: { x: 0.5, y: 0.5 },
};

function resize() {
  state.width = window.innerWidth;
  state.height = window.innerHeight;
  canvas.width = Math.floor(state.width * state.ratio);
  canvas.height = Math.floor(state.height * state.ratio);
  canvas.style.width = `${state.width}px`;
  canvas.style.height = `${state.height}px`;
  ctx.setTransform(state.ratio, 0, 0, state.ratio, 0, 0);
  seedParticles();
}

function seedParticles() {
  const count = Math.min(120, Math.floor((state.width * state.height) / 11000));
  state.particles = Array.from({ length: count }, (_, index) => ({
    x: Math.random() * state.width,
    y: Math.random() * state.height,
    seed: Math.random() * 1000,
    speed: 0.18 + Math.random() * 0.42,
    weight: 0.45 + Math.random() * 1.2,
    phase: index / count,
  }));
}

let isCanvasVisible = true;
const canvasObserver = new IntersectionObserver((entries) => {
  isCanvasVisible = entries[0].isIntersecting;
}, { threshold: 0.01 });
canvasObserver.observe(canvas);

function drawSeal(cx, cy, size, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = `rgba(168, 58, 42, ${alpha})`;
  ctx.lineWidth = 1.35;
  ctx.lineJoin = "miter";

  const half = size / 2;
  const segments = 12;

  // 模拟手工雕刻斑驳线条
  const drawRoughLine = (x1, y1, x2, y2) => {
    ctx.beginPath();
    let prevX = x1;
    let prevY = y1;
    for (let i = 1; i <= segments; i++) {
      const t = i / segments;
      const targetX = x1 + (x2 - x1) * t;
      const targetY = y1 + (y2 - y1) * t;

      // 使用坐标的哈希/三角函数噪点，使驳杂效果在缩放和运动时保持静态稳定，防止高频抖动
      const noiseX = Math.sin(targetX * 0.45 + targetY * 0.75) * 0.5;
      const noiseY = Math.cos(targetX * 0.75 - targetY * 0.45) * 0.5;

      // 局部断线模拟风化
      if (Math.sin(targetX * 9 + targetY * 13) > -0.76) {
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(targetX + noiseX, targetY + noiseY);
        ctx.stroke();
      }
      prevX = targetX + noiseX;
      prevY = targetY + noiseY;
    }
  };

  // 四个框边
  drawRoughLine(-half, -half, half, -half); // 上
  drawRoughLine(half, -half, half, half);   // 右
  drawRoughLine(half, half, -half, half);   // 下
  drawRoughLine(-half, half, -half, -half); // 左

  // 绘制斑驳印文（中式纹理）
  const step = size / 5;
  for (let i = -2; i <= 2; i += 1) {
    if (i === 0) continue; // 虚实相生，中间留空
    ctx.beginPath();
    const startX = -size / 2 + step;
    const startY = i * step * 0.72;
    const endX = size / 2 - step;
    const endY = i * step * 0.2;

    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(
      -step + Math.sin(i * 4) * 2,
      i * step + Math.cos(i * 2) * 2,
      step,
      -i * step * 0.35,
      endX,
      endY
    );
    // 用 Dash 虚线和微噪点制造斑驳纹理
    ctx.setLineDash([size * 0.16 + Math.sin(i) * 6, 2.5 + Math.cos(i) * 1.5, size * 0.2, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function render() {
  state.time += 0.008;

  // 性能挂起：若Canvas不可见或标签页隐藏，则跳过绘制计算
  if (!isCanvasVisible || document.hidden) {
    requestAnimationFrame(render);
    return;
  }

  ctx.clearRect(0, 0, state.width, state.height);

  const gradient = ctx.createLinearGradient(0, 0, state.width, state.height);
  gradient.addColorStop(0, "rgba(37, 60, 92, 0.15)");
  gradient.addColorStop(0.45, "rgba(47, 111, 98, 0.11)");
  gradient.addColorStop(1, "rgba(168, 58, 42, 0.12)");
  ctx.strokeStyle = gradient;

  state.particles.forEach((p) => {
    const driftX = Math.sin(state.time * p.speed + p.seed) * 0.9;
    const driftY = Math.cos(state.time * p.speed * 0.8 + p.seed) * 0.55;
    const pullX = (state.mouse.x - 0.5) * 0.18;
    const pullY = (state.mouse.y - 0.5) * 0.12;

    p.x += driftX + pullX;
    p.y += driftY + pullY;

    if (p.x < -40) p.x = state.width + 40;
    if (p.x > state.width + 40) p.x = -40;
    if (p.y < -40) p.y = state.height + 40;
    if (p.y > state.height + 40) p.y = -40;

    const length = 56 + Math.sin(state.time + p.seed) * 28;
    const angle = Math.sin(state.time * 0.72 + p.seed) * 0.9 + p.phase * Math.PI;

    ctx.beginPath();
    ctx.lineWidth = p.weight;
    ctx.moveTo(p.x, p.y);
    ctx.bezierCurveTo(
      p.x + Math.cos(angle) * length * 0.35,
      p.y + Math.sin(angle) * length * 0.7,
      p.x + Math.cos(angle + 0.8) * length * 0.8,
      p.y + Math.sin(angle + 0.8) * length * 0.55,
      p.x + Math.cos(angle + 1.1) * length,
      p.y + Math.sin(angle + 1.1) * length
    );
    ctx.stroke();
  });

  const pulse = 0.24 + Math.sin(state.time * 1.5) * 0.05;
  drawSeal(state.width * 0.73, state.height * 0.45, Math.min(state.width, state.height) * 0.28, pulse);

  requestAnimationFrame(render);
}

// 绑定 Scroll Reveal IntersectionObserver
const revealSections = document.querySelectorAll(".reveal-section");
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("reveal-visible");
      }
    });
  },
  { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
);
revealSections.forEach((section) => revealObserver.observe(section));

window.addEventListener("resize", resize);
window.addEventListener("pointermove", (event) => {
  state.mouse.x = event.clientX / state.width;
  state.mouse.y = event.clientY / state.height;
});

resize();
render();
