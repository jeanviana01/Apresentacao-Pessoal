const canvas = document.querySelector('.grill-fire');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

const vertexSource = `
  attribute vec2 position;
  varying vec2 uv;
  void main() {
    uv = position * .5 + .5;
    gl_Position = vec4(position, 0., 1.);
  }
`;

const fragmentSource = `
  precision mediump float;
  varying vec2 uv;
  uniform float time;
  uniform sampler2D grill;
  uniform vec2 imageOffset;
  uniform vec2 imageSize;

  float hash(vec2 p) {
    p = fract(p * vec2(.1031, .11369));
    p += dot(p, p.yx + 19.19);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(
      mix(hash(i), hash(i + vec2(1., 0.)), f.x),
      mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x),
      f.y
    );
  }

  void main() {
    vec2 p = (uv - imageOffset) / imageSize;
    if (any(lessThan(p, vec2(0.))) || any(greaterThan(p, vec2(1.)))) discard;
    vec3 photo = texture2D(grill, p).rgb;

    // Only the bright orange coals and flames between the bars flicker.
    float depth = smoothstep(.040, .088, p.y) * (1. - smoothstep(.21, .285, p.y));
    float hot = smoothstep(.24, .68, photo.r) * smoothstep(.14, .47, photo.r - photo.b);
    hot *= smoothstep(.045, .23, photo.g - photo.b);
    float gust = noise(vec2(p.x * 26. + p.y * 11., p.y * 29. - time * 4.8));
    float pulse = noise(vec2(p.x * 14., time * 2.6));
    float heat = depth * hot * (gust * .65 + pulse * .35);
    photo *= 1. - depth * hot * .11;
    photo += heat * vec3(.20, .28, .10);

    // Drift the smoke already visible in the photograph above the grill.
    float smoke = smoothstep(.32, .48, p.y) * smoothstep(.58, .94, p.x);
    float drift = (noise(vec2(p.y * 8. - time * .5, p.x * 9.)) - .5) * .023;
    vec3 shifted = texture2D(grill, p + vec2(drift, -abs(drift) * .65)).rgb;
    photo = mix(photo, shifted, smoke * .64);

    float sparks = 0.;
    for (int i = 0; i < 10; i++) {
      float n = float(i);
      float seed = hash(vec2(n, 3.));
      float life = fract(time * (.22 + seed * .27) + hash(vec2(n, 5.)));
      float x = .59 + seed * .31 + life * .059 + sin(life * 7. + n) * .015;
      float y = .14 + seed * .05 + life * (.18 + seed * .21);
      vec2 d = p - vec2(x, y);
      d.x -= d.y * .36;
      d /= vec2(.00145, .0044 + seed * .003);
      float flicker = smoothstep(.04, .30, life) * (1. - smoothstep(.56, .94, life));
      sparks = max(sparks, exp(-dot(d, d)) * flicker);
    }
    gl_FragColor = vec4(mix(photo, vec3(1., .57, .19), sparks * .85), 1.);
  }
`;

function createProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

async function animateGrill() {
  if (motion.matches) return;
  const photo = new Image();
  photo.src = new URL('./brasa.jpg', import.meta.url);
  try {
    await photo.decode();
  } catch {
    return;
  }
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
  if (!gl) return;
  const program = createProgram(gl);
  if (!program) return;

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const time = gl.getUniformLocation(program, 'time');
  const imageOffset = gl.getUniformLocation(program, 'imageOffset');
  const imageSize = gl.getUniformLocation(program, 'imageSize');
  const mobile = matchMedia('(max-width: 690px)');
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, photo);
  let frame = 0;
  let last = 0;
  let visible = false;

  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (now - last < 1000 / 30) return;
    last = now;
    const width = Math.min(900, canvas.clientWidth);
    const height = Math.round(width * canvas.clientHeight / canvas.clientWidth);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    gl.uniform1f(time, now * .001);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const scale = mobile.matches ? h * .74 / photo.naturalHeight :
      Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
    const sx = photo.naturalWidth * scale / w;
    const sy = photo.naturalHeight * scale / h;
    gl.uniform2f(imageSize, sx, sy);
    gl.uniform2f(imageOffset, (1 - sx) * (mobile.matches ? .64 : .61), 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function update() {
    const active = visible && !document.hidden && !motion.matches;
    if (active && !frame) frame = requestAnimationFrame(draw);
    if (!active && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(canvas);
  document.addEventListener('visibilitychange', update);
  motion.addEventListener('change', update);
}

animateGrill();
