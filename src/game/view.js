import { roster } from "./roster.js";
import * as T from "three";
import { goalLine } from "./motion.js";
import { V, arena } from "./arena.js";
import { athlete, ballModel } from "./athlete.js";
const clampOffset = (v) => Math.max(-1.35, Math.min(1.35, v * 0.31));
function spray(scene) {
  const n = 110 * roster.length,
    arr = new Float32Array(3 * n),
    alpha = new Float32Array(n);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(arr, 3));
  geo.setAttribute("strength", new T.BufferAttribute(alpha, 1));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
  attribute float strength;
  varying float fade;
  void main(){
   vec4 pos=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*pos;
   gl_PointSize=clamp(280.*strength/-pos.z,1.,15.);
   fade=strength;
  }`,
    fragmentShader: `
  varying float fade;
  void main(){
   float d=distance(gl_PointCoord,vec2(.5));
   if(d>.5)discard;
   gl_FragColor=vec4(.91,1.,1.,fade*(1.-smoothstep(.15,.5,d)));
  }`,
  });
  const cloud = new T.Points(geo, mat);
  cloud.frustumCulled = false;
  cloud.renderOrder = 5;
  scene.add(cloud);
  return (state) => {
    let i = 0;
    for (const a of state.actors) {
      const f = a.phase,
        angle = a.speed > 0.05 ? a.travel : a.turn;
      const motion = a.swim + 0.42 * a.tread + 0.55 * a.block + 0.53 * a.swing + 0.21 * a.take;
      for (let j = 0; j < 110; j++) {
        const u = (f * 0.21 + j * 0.61803398875) % 1;
        const radius = 0.344 + Math.sin(j * 73.81) * 0.115 + u * 0.25;
        const dx = Math.cos(j * 2.17) * radius,
          dz = Math.sin(j * 2.17) * radius;
        const wake = u * motion * 1.72;
        arr[3 * i] = a.x + dx - Math.sin(angle) * wake;
        arr[3 * i + 2] = a.z + dz - Math.cos(angle) * wake;
        arr[3 * i + 1] =
          0.027 + Math.sin(u * Math.PI) * (0.06 + motion * 0.35) * (0.55 + 0.55 * Math.cos(j * 13.9));
        alpha[i] = (0.29 + 0.47 * motion) * Math.sin(Math.PI * u) * (0.9 + 0.49 * Math.sin(j * 3.1));
        i++;
      }
    }
    geo.attributes.position.needsUpdate = geo.attributes.strength.needsUpdate = true;
  };
}
export function createView(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(22, 16 / 9, 0.06, 110);
  const venue = new T.Scene();
  const background = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace, samples: 2 });
  const pool = arena(scene, venue),
    players = roster.map((kit, i) => athlete(scene, i, kit)),
    ball = ballModel(scene);
  const particles = spray(scene);
  let w,
    h,
    scale = 1,
    dirty = true;
  const projected = V();
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.8, Math.sqrt(2350000 / (w * h))) * scale;
    renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    dirty = true;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function fit() {
    camera.fov = 12.4;
    const t = (31.5 * Math.PI) / 180;
    const dist = Math.max(15.85 / camera.aspect, 8.5) / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.set(0, dist * Math.sin(t), dist * Math.cos(t) + 1.08);
    camera.lookAt(0, 0, 1.08);
    camera.updateProjectionMatrix();
  }
  const pos = (node, x, y, z) => {
    projected.set(x, y, z).project(camera);
    node.style.left = (projected.x + 1) * 50 + "%";
    node.style.top = (1 - projected.y) * 50 + "%";
  };
  function draw(state, review, marks) {
    const [h] = state.actors;
    players.forEach((pose, i) => pose(state.actors[i]));
    const b = state.ball;
    ball.position.set(b.x, b.y, b.z);
    ball.rotation.set(b.spin * 0.51, b.spin * 0.92, -b.spin);
    pool(state, review);
    particles(state);
    if (review) {
      const subject = state.actors[state.camera];
      const goal = state.camera === 3;
      const guard = state.actors[state.guard];
      const pair = state.pair;
      const x =
        subject.x +
        pair * (guard.x - subject.x) * 0.5 +
        (1 - pair) * (goal ? -0.36 : clampOffset(b.x - subject.x));
      const z =
        subject.z +
        pair * (guard.z - subject.z) * 0.5 +
        (1 - pair) * (goal ? 0.24 * (b.z - subject.z) : clampOffset(b.z - subject.z));
      const yaw = state.angle;
      const spread = Math.hypot(b.x - subject.x, b.z - subject.z);
      const between = Math.hypot(guard.x - subject.x, guard.z - subject.z);
      const range = goal
        ? 3.64
        : 2.48 + Math.max(0, spread - 1.24) * 1.12 + pair * Math.max(0.7, between - 0.57);
      camera.fov = 33;
      camera.position.set(
        x + Math.sin(yaw) * range,
        goal ? 1.1 : 1.1 + 0.42 * (range - 2.48),
        z + Math.cos(yaw) * range,
      );
      camera.lookAt(x, goal ? 0.39 : 0.36 + 0.16 * (range - 2.48), z);
      camera.updateProjectionMatrix();
    } else fit();
    if (review || dirty) {
      background.setSize(canvas.width, canvas.height);
      renderer.setRenderTarget(background);
      renderer.render(venue, camera);
      renderer.setRenderTarget(null);
      scene.background = background.texture;
      dirty = review;
    }
    renderer.render(scene, camera);
    if (marks) {
      const factor = state.phase === "ready" ? h : state.you;
      pos(marks.marker, factor.x, 0.89, factor.z);
      pos(marks.ring, goalLine - 0.04, state.target.y, state.target.z);
      if (!marks.receiver.hidden) {
        const receiver = state.phase === "attack" ? state.selected : (state.throwing?.receiver ?? state.you);
        pos(marks.receiver, receiver.x, 0.75, receiver.z);
      }
      if (state.duringChase) {
        const thief = state.thief;
        pos(marks.thief, thief.x, 0.74, thief.z);
        const horizontal = parseFloat(marks.thief.style.left) - parseFloat(marks.marker.style.left);
        const vertical = parseFloat(marks.thief.style.top) - parseFloat(marks.marker.style.top);
        if (Math.abs(horizontal) < 3.3 && Math.abs(vertical) < 6.2)
          marks.thief.style.top = parseFloat(marks.marker.style.top) - 6.3 + "%";
      }
    }
  }
  resize();
  return {
    draw,
    resize,
    reduce() {
      if (scale > 0.75) {
        scale *= 0.835;
        resize();
      }
    },
  };
}
