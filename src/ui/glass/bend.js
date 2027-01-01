// Glass: bends what lies behind the edges of every pane, like the rim of a
// thick piece of glass, with a light on it.
//
// The kit's own glass pictures the page for each pane, which is right for the
// few that float over it (toolbar, tab bar) but too much for
// every card. Behind a card or the sidebar there is only the background
// picture (ui/glass/Wall.jsx), so here one small WebGL program draws all their
// rims from that one image; a dialog or menu gets one picture of the page,
// taken when it opens. Each rim is a canvas in its pane, under the content, so
// it goes wherever the pane goes. Without WebGL2 panes keep their plain edges.
import { drawDom } from "../../components/liquid-glass/dom-snapshot";

const ON_PICTURE = ".spine, .app main :is(.card, .panel, .cv-panel, .cv-week, .cv-month, .widget)";
const ON_PAGE = ".modal, .status-menu, .accent-menu, .drp-pop";
const RIM = 22; // px, how far in from the edge it bends
const REST = 800; // ms to keep looking after something happened

const VERTEX = `#version 300 es
in vec2 corner; void main() { gl_Position = vec4(corner, 0., 1.); }`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D behind;
uniform vec2 size, at, view;     // the pane and where it is, and the window, in px
uniform vec2 slice, origin;      // the part drawn: from, height; and where on the sheet
uniform float scale, radius, rim, blur, bright, vivid, lit, fringe, clear;
uniform vec4 fill, dim;
out vec4 color;
void main() {
  vec2 f = gl_FragCoord.xy - origin;
  vec2 p = vec2(f.x / scale, slice.x + slice.y - f.y / scale);
  vec2 q = p - size / 2.;
  vec2 k = abs(q) - size / 2. + radius;
  float inside = -(length(max(k, 0.)) + min(max(k.x, k.y), 0.) - radius);
  float t = clamp(1. - inside / rim, 0., 1.);
  if (t <= 0. || inside < -1.) { color = vec4(0.); return; }
  vec2 out_ = k.x > 0. && k.y > 0. ? normalize(k) : k.x > k.y ? vec2(1., 0.) : vec2(0., 1.);
  out_ *= mix(vec2(-1.), vec2(1.), step(0., q));
  // A round edge: hardly any bend at first, the most at the very rim.
  float bend = (1. - sqrt(1. - t * t)) * rim * 2.;
  // As blurred as the pane's own glass, so the two run into each other. Each
  // look is a little further in or out for another colour: the fringe.
  vec3 c = vec3(0.), sum = vec3(0.);
  float lod = log2(1. + blur * .5);
  for (int i = 0; i < 20; i++) {
    float n = float(i) + .5, u = fract(n * .618034);
    vec2 off = vec2(cos(n * 2.399963), sin(n * 2.399963)) * sqrt(n / 20.) * blur * 1.9;
    vec2 from = at + p - out_ * bend * (1. + fringe * (u - .5)) + off;
    vec3 w = mix(vec3(1.), vec3(1. - u, 1. - abs(2. * u - 1.), u), step(.001, fringe)) * exp(-1.6 * n / 20.);
    c += w * textureLod(behind, clamp(from / view, .002, .998), lod).rgb;
    sum += w;
  }
  c /= sum;
  // Then what the browser does to the rest of the pane, in the same order.
  c = mix(c, dim.rgb, dim.a);
  c = clamp(mix(vec3(dot(c, vec3(.213, .715, .072))), c, vivid) * bright, 0., 1.);
  c = mix(c, fill.rgb, fill.a * mix(1. - clear, 1., smoothstep(1., .25, t)));
  // Light from the upper left, its echo at the lower right, a little all round.
  float l = dot(out_, normalize(vec2(-.55, -.83)));
  float glint = .3 + .7 * (l > 0. ? l * l : .6 * l * l);
  c += (1. - c) * glint * lit * (smoothstep(1.7, .5, inside) + .22 * t * t * t * t);
  float a = smoothstep(0., .6, t) * clamp(inside * scale + .5, 0., 1.);
  color = vec4(c * a, a);
}`;

function program(gl) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) return null;
  gl.useProgram(made);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(made, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  return made;
}

// Any CSS colour as [r, g, b, a], each 0 to 1.
const pixel = typeof document === "undefined" ? null : Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
const colors = new Map();
function rgba(css) {
  if (!colors.has(css)) {
    if (colors.size > 200) colors.clear();
    pixel.clearRect(0, 0, 1, 1);
    pixel.fillStyle = css;
    pixel.fillRect(0, 0, 1, 1);
    colors.set(css, [...pixel.getImageData(0, 0, 1, 1).data].map((v) => v / 255));
  }
  return colors.get(css);
}

// Starts it; returns what stops it and takes the rims away.
export function bendEdges() {
  const shared = document.createElement("canvas");
  const gl = shared.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
  const made = gl && program(gl);
  if (!made) return () => {};
  const uniform = Object.fromEntries(["size", "at", "view", "slice", "origin", "scale", "radius", "rim", "blur", "bright", "vivid", "lit", "fringe", "clear", "fill", "dim"]
    .map((name) => [name, gl.getUniformLocation(made, name)]));

  const rims = new Map(); // pane -> { canvas, ctx, in: how far inside the pane, over: is it over the page, page: its own picture of the page, drawn: what it shows }
  let wall = null; // { texture, key }
  let until = 0, frame = 0, next = 0;

  const texture = (canvas) => {
    const made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };
  const blank = () => Object.assign(document.createElement("canvas"), { width: innerWidth, height: innerHeight });

  // The background picture as it lies behind the window (object-fit: cover).
  function paintWall() {
    const img = document.querySelector(".glass-wall img");
    if (!img?.complete || !img.naturalWidth) return;
    const key = `${innerWidth} ${innerHeight} ${img.src}`;
    if (wall?.key === key) return;
    const canvas = blank();
    const by = Math.max(innerWidth / img.naturalWidth, innerHeight / img.naturalHeight);
    const [w, h] = [img.naturalWidth * by, img.naturalHeight * by];
    canvas.getContext("2d").drawImage(img, (innerWidth - w) / 2, (innerHeight - h) / 2, w, h);
    if (wall) gl.deleteTexture(wall.texture);
    wall = { texture: texture(canvas), key };
  }

  // The page under a dialog or menu, which stands still while that is open.
  function paintPage(pane) {
    const canvas = blank();
    const window_ = new DOMRect(0, 0, innerWidth, innerHeight);
    const own = pane.closest(".modal-backdrop") ?? pane;
    try {
      drawDom(canvas.getContext("2d"), document.body, {
        origin: window_, region: window_, pinnedIn: window_,
        skip: (el) => el === own || el.matches(".leaving, .drp-backdrop"),
      });
      return texture(canvas);
    } catch { return null; } // then the background picture will do
  }

  function find() {
    for (const [pane, rim] of rims) {
      if (pane.isConnected) continue;
      if (rim.page) gl.deleteTexture(rim.page);
      rims.delete(pane);
    }
    for (const pane of document.querySelectorAll(`${ON_PICTURE}, ${ON_PAGE}`)) {
      if (rims.has(pane) || pane.parentElement.closest(".card, .panel, .swiped-away")) continue;
      const canvas = document.createElement("canvas");
      canvas.className = "bend";
      canvas.setAttribute("aria-hidden", "true");
      const over = pane.matches(ON_PAGE), page = over ? paintPage(pane) : null;
      pane.dataset.bends = "";
      // It takes the place of the pane's border, except where a pane clips.
      const border = pane.clientLeft, clips = getComputedStyle(pane).overflow !== "visible";
      if (!clips) Object.assign(canvas.style, { inset: `${-border}px`, width: `calc(100% + ${2 * border}px)`, height: `calc(100% + ${2 * border}px)` });
      pane.append(canvas);
      rims.set(pane, { canvas, ctx: canvas.getContext("2d"), in: clips ? border : 0, over, page, drawn: "" });
    }
  }

  // What has to be drawn of a pane's rim, or nothing if it still stands.
  function plan(pane, rim) {
    const box = rim.canvas.getBoundingClientRect();
    // offsetWidth: its size without a scale it is animated by.
    const [w, h] = [rim.canvas.offsetWidth, rim.canvas.offsetHeight];
    if (w < 8 || h < 8 || box.bottom < -40 || box.top > innerHeight + 40) return null;
    const style = getComputedStyle(pane);
    const filter = `${style.backdropFilter} ${getComputedStyle(pane, "::before").backdropFilter}`;
    const back = pane.parentElement.matches(".modal-backdrop") ? getComputedStyle(pane.parentElement).backgroundColor : "transparent";
    const scrolled = pane.scrollTop;
    const key = [box.x, box.y, w, h, scrolled, style.backgroundColor, back, style.borderTopLeftRadius, filter, wall.key].join();
    if (key === rim.drawn) return null;
    rim.drawn = key;
    // A pane that scrolls inside takes the canvas along: bring it back.
    rim.canvas.style.transform = scrolled ? `translateY(${scrolled}px)` : "";

    const sharp = Math.min(devicePixelRatio, 2, Math.sqrt(1.5e6 / (w * h)));
    const [cw, ch] = [Math.round(w * sharp), Math.round(h * sharp)];
    if (rim.canvas.width !== cw || rim.canvas.height !== ch) Object.assign(rim.canvas, { width: cw, height: ch });
    else rim.ctx.clearRect(0, 0, cw, ch);
    const fill = rgba(style.backgroundColor);
    if (fill[3] < 0.02) return null; // a pane without glass
    // Only what is on screen of a long card.
    const from = Math.max(0, Math.floor((-box.y - 60) * sharp));
    const tall = Math.min(ch, Math.ceil((innerHeight - box.y + 60) * sharp)) - from;
    if (tall <= 0) return null;
    const radius = Math.min(Math.max(0, parseFloat(style.borderTopLeftRadius) - rim.in), w / 2, h / 2);
    const amount = (name, or) => parseFloat(filter.split(`${name}(`)[1] ?? or);
    return {
      rim, cw, ch, from, tall, sharp, size: [w, h], at: [box.x, box.y], fill, dim: rgba(back),
      // No deeper than the corners are round, or its inside would have a notch.
      deep: Math.min(RIM, Math.max(8, radius), Math.min(w, h) * 0.3), radius,
      // Over the page (text, buttons) only softly: a clear edge or a colour
      // fringe there makes specks of what's behind it.
      fringe: rim.over ? 0 : 0.14, clear: rim.over ? 0.15 : 0.55,
      blur: Math.max(1, amount("blur", 0)), bright: amount("brightness", 1), vivid: amount("saturate", 1),
    };
  }

  // All of them on one sheet, side by side and then below, and from there to
  // each pane: taking a picture out of WebGL is what costs, so once a frame.
  function drawRims(plans) {
    const room = Math.max(...plans.map((p) => p.cw), Math.ceil(innerWidth * 2));
    let x = 0, y = 0, row = 0;
    for (const p of plans) {
      if (x + p.cw > room) { x = 0; y += row; row = 0; }
      Object.assign(p, { x, y });
      x += p.cw;
      row = Math.max(row, p.tall);
    }
    if (shared.width < room || shared.height < y + row) Object.assign(shared, { width: Math.max(shared.width, room), height: Math.max(shared.height, y + row) });
    gl.disable(gl.SCISSOR_TEST);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    gl.uniform2f(uniform.view, innerWidth, innerHeight);
    gl.uniform1f(uniform.lit, document.documentElement.dataset.theme === "light" ? 0.9 : 0.5);
    for (const p of plans) {
      const bottom = shared.height - p.y - p.tall; // WebGL counts from below
      gl.bindTexture(gl.TEXTURE_2D, p.rim.page ?? wall.texture);
      gl.uniform2f(uniform.origin, p.x, bottom);
      gl.uniform2fv(uniform.size, p.size);
      gl.uniform2fv(uniform.at, p.at);
      gl.uniform2f(uniform.slice, p.from / p.sharp, p.tall / p.sharp);
      gl.uniform1f(uniform.scale, p.sharp);
      gl.uniform1f(uniform.rim, p.deep);
      for (const name of ["radius", "blur", "bright", "vivid", "fringe", "clear"]) gl.uniform1f(uniform[name], p[name]);
      gl.uniform4fv(uniform.fill, p.fill);
      gl.uniform4fv(uniform.dim, p.dim);
      gl.viewport(0, 0, shared.width, shared.height);
      // Only the strips along its sides; the middle is clear.
      const wide = Math.min(Math.ceil(p.deep * p.sharp) + 1, p.cw >> 1);
      for (const [left, top, across, down] of [[0, 0, wide, p.ch], [p.cw - wide, 0, wide, p.ch], [wide, 0, p.cw - 2 * wide, wide], [wide, p.ch - wide, p.cw - 2 * wide, wide]]) {
        const [a, b] = [Math.max(top, p.from), Math.min(top + down, p.from + p.tall)];
        if (b <= a || across <= 0) continue;
        gl.scissor(p.x + left, bottom + p.tall - (b - p.from), across, b - a);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    for (const p of plans) p.rim.ctx.drawImage(shared, p.x, p.y, p.cw, p.tall, 0, p.from, p.cw, p.tall);
  }

  function lookAgain() {
    frame = 0;
    if (gl.isContextLost()) return;
    const start = performance.now();
    const late = start < next;
    if (!late) {
      paintWall();
      if (wall) find();
      const plans = !wall ? [] : [...rims].map(([pane, rim]) => plan(pane, rim)).filter(Boolean);
      if (plans.length) drawRims(plans);
      // Where it's slow (no graphics card), less often: a rim moves with its
      // pane anyway, only what is bent in it comes a little late.
      next = performance.now() + Math.min(200, 3 * Math.max(0, performance.now() - start - 4));
    }
    if (late || performance.now() < until) frame = requestAnimationFrame(lookAgain);
  }
  // Something may have moved: look on every frame until it's quiet again.
  const stir = () => {
    until = performance.now() + REST;
    frame ||= requestAnimationFrame(lookAgain);
  };
  const touch = (e) => { if (e.pointerType === "touch") stir(); };

  const changes = new MutationObserver(stir);
  changes.observe(document.body, { childList: true, subtree: true });
  changes.observe(document.documentElement, { attributes: true });
  const quiet = { capture: true, passive: true };
  const on = [["scroll", stir], ["resize", stir], ["load", stir], ["transitionrun", stir], ["animationstart", stir], ["pointermove", touch]];
  on.forEach(([name, fn]) => window.addEventListener(name, fn, quiet));
  stir();
  return () => {
    cancelAnimationFrame(frame);
    until = 0;
    changes.disconnect();
    on.forEach(([name, fn]) => window.removeEventListener(name, fn, quiet));
    for (const [pane, { canvas }] of rims) { canvas.remove(); delete pane.dataset.bends; }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}
