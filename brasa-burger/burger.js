const canvas = document.querySelector('#burger');
const scene = canvas.closest('.hero-scene');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const context = canvas.getContext('2d');
const stage = { width: 800, height: 690, center: 400, ground: 548 };
const photoName = './ingredientes-brasa.png';
const viewer = canvas.parentElement;
const hero = scene.closest('.hero');
const mobile = matchMedia('(max-width: 690px)');

// Each atlas cell contains the complete ingredient, including its rim and underside.
const layers = [
  { rect: [34, 90, 487, 319], width: 360, depth: .83, rest: 548, start: .04, fall: .60, drift: -19, tilt: -.09, rebound: 4 },
  { rect: [527, 42, 1004, 331], width: 414, depth: .70, rest: 497, start: .72, fall: .70, drift: 39, tilt: .17, rebound: 3, flutter: .065 },
  { rect: [1045, 87, 1510, 322], width: 307, depth: .70, rest: 472, start: 1.47, fall: .60, drift: -27, tilt: -.16, rebound: 2, flutter: .025 },
  { rect: [28, 404, 495, 649], width: 356, depth: .70, rest: 453, start: 2.13, fall: .60, drift: 20, tilt: .10, rebound: 2.5 },
  { rect: [529, 380, 1005, 663], width: 370, depth: .79, rest: 424, start: 2.79, fall: .54, drift: -24, tilt: -.14, rebound: 3.4 },
  { rect: [1034, 408, 1517, 645], width: 393, depth: .69, rest: 350, start: 3.40, fall: .67, drift: 38, tilt: .17, rebound: 2, flutter: .075 },
  { rect: [23, 714, 500, 990], width: 366, depth: .83, rest: 342, start: 4.13, fall: .61, drift: -27, tilt: -.12, rebound: 4 },
];

const last = layers.at(-1);
const impact = last.start + last.fall;
const duration = impact + .39;
const playbackRate = 3;
const clamp = value => Math.min(1, Math.max(0, value));
const smooth = value => value * value * (3 - 2 * value);

function drawContactShadow(opacity) {
  context.save();
  context.translate(stage.center, stage.ground - 4);
  context.scale(1, .135);
  const shade = context.createRadialGradient(0, 0, 8, 0, 0, 210);
  shade.addColorStop(0, 'rgba(8,5,3,.82)');
  shade.addColorStop(.64, 'rgba(8,5,3,.42)');
  shade.addColorStop(1, 'rgba(8,5,3,0)');
  context.globalAlpha = opacity;
  context.fillStyle = shade;
  context.fillRect(-210, -210, 420, 420);
  context.restore();
}

function position(layer, seconds, stageTop) {
  const flightTime = seconds - layer.start;
  const travel = clamp(flightTime / layer.fall);
  const settleTime = Math.max(0, flightTime - layer.fall);
  const rebound = settleTime < .32
    ? Math.sin(settleTime * 32) * (1 - settleTime / .32) ** 2
    : 0;
  const distance = layer.rest - stageTop + 65;
  const flutter = (layer.flutter ?? 0) * Math.sin(travel * Math.PI * 3) * Math.sin(travel * Math.PI);
  return {
    lift: distance * (1 - travel ** 2.25) + layer.rebound * rebound,
    x: layer.drift * (1 - smooth(travel)),
    angle: layer.tilt * (1 - travel) + flutter + layer.tilt * rebound * .14,
    stretch: 1 - .032 * rebound,
  };
}

function start(photo) {
  let frame = 0;
  let time = 0;
  let started;
  let projection;
  function resizeCanvas() {
    const viewport = viewer.getBoundingClientRect();
    if (!viewport.width || !viewport.height) return;
    const bleed = mobile.matches ? 12 : Math.max(0, viewport.top - hero.getBoundingClientRect().top);
    viewer.style.setProperty('--scene-bleed', bleed + 'px');
    const density = Math.min(devicePixelRatio, 3);
    const pixelsWide = Math.round(viewport.width * density);
    const pixelsHigh = Math.round((viewport.height + bleed) * density);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
    const unitX = canvas.width / stage.width;
    const unitY = viewport.height * density / stage.height;
    projection = { unitX, unitY, density, offsetY: bleed * density };
    draw();
  }

  function draw() {
    if (!projection) return;
    const { unitX, unitY, density, offsetY } = projection;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(unitX, 0, 0, unitY, 0, offsetY);
    drawContactShadow(smooth(clamp((time - .30) / .34)));
    const stageTop = -offsetY / unitY;

    for (const layer of layers) {
      if (time < layer.start) continue;
      const [left, top, right, bottom] = layer.rect;
      const sourceWidth = right - left, sourceHeight = bottom - top;
      const pose = position(layer, time, stageTop);
      const height = layer.width * sourceHeight / sourceWidth * layer.depth * pose.stretch;
      context.save();
      context.translate(stage.center + pose.x, layer.rest - pose.lift);
      context.rotate(pose.angle);
      const proximity = smooth(1 - clamp(pose.lift / 65));
      context.shadowColor = 'rgba(16,7,3,' + .56 * proximity + ')';
      context.shadowBlur = 7 * density;
      context.shadowOffsetY = 3 * density;
      context.drawImage(photo, left, top, sourceWidth, sourceHeight,
        -layer.width / 2, -height, layer.width, height);
      context.restore();
    }
  }
  function finish() {
    cancelAnimationFrame(frame);
    time = duration;
    draw();
    scene.classList.remove('preparing', 'assembling');
    scene.classList.add('assembled');
  }
  function tick(now) {
    started ??= now;
    time = Math.min(duration, (now - started) * playbackRate / 1000);
    if (time >= duration) {
      finish();
      return;
    }
    if (time >= impact) scene.classList.add('landed');
    draw();
    frame = requestAnimationFrame(tick);
  }
  const resize = new ResizeObserver(resizeCanvas);
  resize.observe(viewer);
  resize.observe(hero);
  mobile.addEventListener('change', resizeCanvas);
  resizeCanvas();
  motion.addEventListener('change', () => {
    if (motion.matches) finish();
  });

  if (motion.matches) {
    finish();
  } else {
    scene.classList.replace('preparing', 'assembling');
    draw();
    frame = requestAnimationFrame(tick);
  }
}

async function load() {
  if (!context) return;
  if (!motion.matches) scene.classList.add('preparing');
  const photo = new Image();
  photo.src = new URL(photoName, import.meta.url);
  try {
    await photo.decode();
    start(photo);
  } catch {
    scene.classList.remove('preparing');
  }
}

load();
