import { roster } from "./roster.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { goalLine, sideLine } from "./motion.js";
import { unit } from "./drill.js";
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function paint(color, specular = 0x202020, shininess = 30) {
  return new T.MeshPhongMaterial({ color, specular, shininess });
}
export function shape(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, mat);
  parent.add(m);
  m.position.set(x, y, z);
  return m;
}
const boxGeo = new T.BoxGeometry();
export function box(parent, mat, x, y, z, w, h, d) {
  const m = shape(parent, boxGeo, mat, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const sphere = new T.SphereGeometry(1, 11, 8),
  small = new T.SphereGeometry(1, 7, 5);
export function oval(parent, mat, x, y, z, w, h, d) {
  const m = shape(parent, w + h + d < 0.17 ? small : sphere, mat, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function rod(parent, mat, from, to, r) {
  const v = to.clone().sub(from);
  const m = shape(parent, new T.CylinderGeometry(r, r, v.length(), r < 0.016 ? 6 : 9), mat);
  m.position.copy(to).lerp(from, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize());
  return m;
}
export function flatten(parent) {
  const byMat = new Map();
  for (const child of parent.children) {
    if (!child.isMesh) continue;
    child.updateMatrix();
    let geo = child.geometry.clone().applyMatrix4(child.matrix);
    if (!geo.index) geo = geo.toNonIndexed();
    if (!byMat.has(child.material)) byMat.set(child.material, []);
    byMat.get(child.material).push(geo);
  }
  for (const m of [...parent.children]) if (m.isMesh) parent.remove(m);
  for (const [mat, items] of byMat) shape(parent, mergeGeometries(items), mat);
}
export function graphic(w, h, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"), w, h);
  const t = new T.CanvasTexture(canvas);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function waterMap() {
  const N = 512,
    K = 13,
    rng = randomGenerator(8),
    a = new Uint8Array(N * N * 4);
  const grid = Array.from({ length: K * K }, () => [rng() * 0.8 + 0.1, rng() * 0.8 + 0.1]);
  const waves = Array.from({ length: 26 }, (_, i) => {
    let u = 3 + i * 0.72,
      dir = rng() * 6.28;
    return [Math.round(Math.cos(dir) * u), Math.round(Math.sin(dir) * u), rng() * 6.28];
  });
  for (let i = 0; i < N * N; i++) {
    const x = (i % N) / N,
      y = Math.floor(i / N) / N;
    let nx = 0,
      ny = 0;
    for (const [u, v, p] of waves) {
      const f = Math.sin(6.283185 * (x * u + y * v) + p) / Math.hypot(u, v);
      nx += u * f;
      ny += v * f;
    }
    const X = x * K + 0.095 * nx,
      Y = y * K + 0.084 * ny;
    let d1 = 9,
      d2 = 9;
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        let col = Math.floor(X) + dx,
          row = Math.floor(Y) + dy;
        const pt = grid[((col + K) % K) + ((row + K) % K) * K];
        const d = (X - col - pt[0]) ** 2 + (Y - row - pt[1]) ** 2;
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) d2 = d;
      }
    const dist = Math.sqrt(d2) - Math.sqrt(d1);
    a[4 * i] = unit(0.5 + nx * 0.07) * 255;
    a[4 * i + 1] = unit(0.5 + ny * 0.07) * 255;
    a[4 * i + 2] = 255 * (0.65 * Math.exp(-dist * 36) + 0.35 * Math.exp(-dist * 7));
    a[4 * i + 3] = rng() * 255;
  }
  const tex = new T.DataTexture(a, N, N, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
function water(scene, venue) {
  const swimmers = Array.from({ length: roster.length }, () => new T.Vector3());
  const headings = Array.from({ length: roster.length }, () => new T.Vector2());
  const uniforms = {
    noiseMap: { value: waterMap() },
    time: { value: 0 },
    swimmers: { value: swimmers },
    headings: { value: headings },
    orb: { value: V() },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
 varying vec2 world;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  world=p.xz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `
 uniform sampler2D noiseMap;
 uniform float time;
 uniform vec3 swimmers[${roster.length}];
 uniform vec2 headings[${roster.length}];
 uniform vec3 orb;
 varying vec2 world;
 void main(){
  vec2 p=world;
  float t=time;
  vec2 w=p*vec2(.109,.158);
  vec4 a=texture2D(noiseMap,w+vec2(.024,-.014)*t);
  vec4 b=texture2D(noiseMap,w.yx*.64+vec2(.017,.013)*t);
  vec2 n=(a.rg+b.gr-1.);
  vec4 fine=texture2D(noiseMap,w*2.35+n*.075-vec2(.02,.031)*t);
  float foam=0.,shadow=0.,rings=0.;
  float ballDist=length(p-orb.xz);
  float nearBall=1.-smoothstep(.15,.43,orb.y);
  rings+=sin(ballDist*36.-t*8.)*.55*nearBall*exp(-ballDist*3.);
  for(int i=0;i<${roster.length};i++){
    vec2 delta=p-swimmers[i].xy;
    if(dot(delta,delta)>8.)continue;
    float r=length(delta);
    shadow+=1.-smoothstep(.0,.82,length(delta+vec2(-.18,.12)));
    if(swimmers[i].z>.002){
      vec2 axis=headings[i];
      float behind=-dot(axis,delta);
      float trail=1.-smoothstep(.0,.48,abs(dot(vec2(axis.y,-axis.x),delta)+.24*n.y));
      foam+=swimmers[i].z*max(0.,1.4*fine.b+a.b-.12)*trail*smoothstep(.15,.55,behind)*(1.-smoothstep(.65,2.1,behind));
      float wave=abs(dot(vec2(axis.y,-axis.x),delta))-.32-.27*behind;
      float wake=smoothstep(.22,.83,behind)*(1.-smoothstep(.8,2.4,behind))*swimmers[i].z;
      rings+=.77*sin(wave*22.-t*4.)*wake*exp(-abs(wave)*2.);
      foam+=wake*(1.-smoothstep(.0,.2,abs(wave+n.g*.12)))*fine.b*1.6;
    }
    float q=r+.14*n.x+.095*fine.g;
    float ripple=sin(q*22.-t*5.2);
    rings+=smoothstep(.22,.45,r)*exp(-r*1.6)*ripple;
    float spray=1.-smoothstep(.0,.33,abs(q-.36));
    foam+=spray*max(0.,(fine.b*2.15+a.b)*(.94+.67*swimmers[i].z)+.32*ripple-.18);
  }
  n+=fine.rg*.19-.095+rings*.21;
  vec3 eye=normalize(cameraPosition-vec3(p.x,0.,p.y));
  vec2 floorUV=p+n*.125-eye.xz*.78;
  vec2 cell=abs(fract(floorUV*4.)-.5);
  float tiles=smoothstep(.463,.499,max(cell.x,cell.y));
  vec2 lane=abs(floorUV);
  float hline=step(abs(lane.y-5.8),.072)*step(lane.x,11.55);
  float vline=step(abs(lane.x-11.48),.073)*step(lane.y,6.35);
  float mid=step(lane.x,.045)*step(lane.y,10.);
  float seal=length(floorUV);
  mid*=smoothstep(1.05,1.24,seal);
  float logo=step(abs(seal-1.),.026);
  float waveY=floorUV.y+.081*sin(floorUV.x*6.4);
  logo+=step(abs(floorUV.x),.65)*step(abs(waveY),.35)*step(abs(fract(.5+waveY*4.)-.5),.18);
  float marks=max(max(hline,vline),mid*.77);
  float d=min(13.72-abs(p.x),10.55-abs(p.y));
  float caustic=texture2D(noiseMap,p*.175+n*.042+t*.011).b;
  caustic+=.67*texture2D(noiseMap,w.yx*.75-n*.07-t*.018).b;
  float light=.48+.15*sin(.82*p.x+1.6*p.y+n.x)+.11*sin(p.y*2.+n.y)+.11*cos(p.x*1.6);
  vec3 base=mix(vec3(.006,.21,.53),vec3(.016,.775,.87),light);
  base+=vec3(.025,.105,.1)*(1.-smoothstep(1.,5.,abs(p.y)));
  base+=vec3(.28,.44,.33)*caustic;
  base*=1.-marks*.42-tiles*.052-logo*.23;
  base*=.69+.31*smoothstep(0.,.61,d);
  base*=.77+.23*smoothstep(-10.55,-9.6,p.y+n.y*.076);
  base*=1.-.39*(1.-smoothstep(.04,.21,abs(abs(p.y-.07)-10.06)));
  base*=1.-.33*(1.-smoothstep(.05,.21,abs(abs(p.x-.18)-12.5)))*step(abs(p.y),1.6);
  base*=1.-.45*min(shadow,1.);
  vec3 normal=normalize(vec3(.46*n.x,1.,.53*n.y));
  vec3 ray=reflect(-eye,normal);
  float fresnel=.065+.51*pow(1.-clamp(dot(eye,normal),0.,1.),3.);
  vec2 reflected=ray.xz/max(.22,ray.y);
  vec2 panel=abs(fract(reflected*vec2(1.5,2.7))-.5);
  float skylight=(1.-smoothstep(.18,.28,panel.x))*(1.-smoothstep(.018,.073,panel.y));
  float glint=pow(max(0.,dot(ray,normalize(vec3(-.25,.84,-.64)))),142.);
  vec3 ceiling=mix(vec3(.02,.13,.28),vec3(.7,.84,1.),smoothstep(.17,.95,ray.y));
  base=mix(base,ceiling,fresnel);
  base+=vec3(.63,.8,.99)*(skylight*(.08+fresnel*.39)+.37*glint)+.135*rings;
  base+=vec3(.48,.49,.5)*(1.-smoothstep(.0,.077,abs(abs(p.x+n.x*.29)-12.5)))*step(abs(p.y),1.57);
  base+=vec3(.25,.28,.31)*(1.-smoothstep(.0,.11,abs(abs(p.y+n.y*.32)-1.58)))*step(12.5,abs(p.x));
  base*=1.-.48*(1.-smoothstep(.024,.225+.062*orb.y,length(p-orb.xz+orb.y*vec2(-.22,.13))));
  base=mix(base,vec3(.93,.99,1.),clamp(foam,0.,1.));
  gl_FragColor=vec4(base,.749+min(.251,foam+glint*.56+fresnel*.4+skylight*.21));
 }`,
  });
  const plane = shape(scene, new T.PlaneGeometry(27.44, 21.1), material);
  plane.rotation.x = -Math.PI / 2;
  plane.renderOrder = 2;
  box(venue, new T.MeshBasicMaterial({ color: 0x007eae }), 0, -2.05, 0, 34, 0.1, 28);
  return (state) => {
    uniforms.time.value = state.time;
    uniforms.orb.value.set(state.ball.x, state.ball.y, state.ball.z);
    state.actors.forEach((s, i) => {
      swimmers[i].set(s.x, s.z, s.swim + s.block + 0.56 * s.tread);
      headings[i].set(
        Math.sin(s.speed > 0.05 ? s.travel : s.turn),
        Math.cos(s.speed > 0.05 ? s.travel : s.turn),
      );
    });
  };
}
function goal(scene, side) {
  const g = group(scene, goalLine * side, 0, 0);
  const white = paint(0xfffefa),
    blue = paint(0x1b5485);
  for (const sign of [-1, 1]) {
    const z = sign * 1.54;
    box(g, white, 0.04 * side, 0.47, z, 0.08, 1.02, 0.08);
    box(g, white, 0.49 * side, 0.045, z, 1.07, 0.102, 0.11);
    rod(g, white, V(0, 0.92, z), V(0.96 * side, 0.055, z), 0.026);
    box(g, blue, 0.59 * side, -0.04, z, 0.6, 0.09, 0.075);
  }
  box(g, white, 0.04 * side, 0.94, 0, 0.08, 0.08, 3.16);
  box(g, white, 0.99 * side, 0.054, 0, 0.1, 0.116, 3.26);
  flatten(g);
  const orig = [],
    strength = [];
  function pt(u, v) {
    orig.push(side * (0.99 * u + 0.13 * Math.sin(u * Math.PI)), 0.94 - 0.88 * u, v);
    strength.push(Math.sin(Math.PI * u) * Math.cos((v / 1.58) * Math.PI * 0.5));
  }
  for (let i = 0; i <= 28; i++)
    for (let j = 0; j < 10; j++) {
      pt(j / 10, (i / 28) * 3.08 - 1.54);
      pt((j + 1) / 10, (i / 28) * 3.08 - 1.54);
    }
  for (let j = 0; j <= 10; j++)
    for (let i = 0; i < 28; i++) {
      pt(j / 10, (i / 28) * 3.08 - 1.54);
      pt(j / 10, ((i + 1) / 28) * 3.08 - 1.54);
    }
  for (const z of [-1.54, 1.54])
    for (let i = 1; i <= 9; i++) {
      const u = i * 0.1;
      orig.push(
        side * u,
        0.94 - 0.88 * u,
        z,
        side * u,
        0.06,
        z,
        0,
        0.94 - 0.88 * u,
        z,
        side * u,
        0.94 - 0.88 * u,
        z,
      );
      strength.push(0, 0, 0, 0);
    }
  const net = new T.BufferGeometry(),
    pos = new T.Float32BufferAttribute(orig, 3);
  net.setAttribute("position", pos);
  const lines = new T.LineSegments(
    net,
    new T.LineBasicMaterial({ color: 0xf7fbff, transparent: true, opacity: 0.81 }),
  );
  lines.renderOrder = 4;
  g.add(lines);
  return (amount) => {
    if (side === -1) return;
    for (let i = 0; i < strength.length; i++) pos.setX(i, orig[3 * i] + amount * strength[i]);
    pos.needsUpdate = true;
  };
}
function deck(scene, live) {
  const ropes = group(live);
  const g = group(scene);
  const edge = paint(0xeaffff),
    blue = paint(0x113966),
    side = paint(0x124b7e);
  const steel = paint(0x8aa3b0, 0xffffff, 58),
    tile = paint(0x94afbf),
    dark = paint(0x193e67);
  const red = paint(0xf92013),
    gold = paint(0xffc312),
    green = paint(0x09ad6a);
  const white = paint(0xe4f6ff);
  const floater = new T.CylinderGeometry(0.062, 0.062, 0.117, 10, 1, true);
  for (const s of [-1, 1]) {
    for (let i = -22; i <= 22; i++) box(g, dark, i * 0.61, 0.049, s * 11.2, 0.014, 0.006, 1.27);
    for (const x of [0, 2, 5, 6, 12.5]) {
      const stripe = x === 6 ? gold : x === 2 || x === 5 ? red : edge;
      for (const dir of [-1, 1]) box(g, stripe, (goalLine - x) * dir, 0.062, s * 10.83, 0.12, 0.028, 0.53);
    }
    for (const z of [10.64, 10.69, 10.74]) box(g, steel, 0, 0.053, s * z, 27.5, 0.011, 0.021);
    for (const x of [13.81, 13.87, 13.93]) box(g, steel, s * x, 0.046, 0, 0.031, 0.011, 21.18);
    for (let n = 0; n < 34; n++) box(g, dark, s * 15.1, 0.039, (n - 16.5) * 0.615, 2.54, 0.012, 0.014);
    for (const z of [-8, -3.3, 3.3, 8]) {
      box(g, dark, s * 14.35, 0.049, z, 0.47, 0.02, 0.68);
      for (let n = 0; n < 11; n++) box(g, steel, s * 14.35, 0.065, z + (n - 5) * 0.058, 0.42, 0.015, 0.022);
    }
    box(g, blue, 0, 0.012, s * 11.21, 33, 0.07, 1.34);
    box(g, side, s * 15.1, 0, 0, 2.83, 0.06, 21.1);
    box(g, edge, s * 13.76, 0.026, 0, 0.09, 0.1, 21.18);
    box(g, edge, 0, 0.026, s * 10.58, 27.54, 0.1, 0.07);
    box(g, tile, 0, 0.0, s * 13.52, 36, 0.05, 3.38);
    for (let i = -28; i <= 28; i++) box(g, steel, i * 0.615, 0.026, s * 13.52, 0.012, 0.007, 3.38);
    for (let i = 0; i < 7; i++) box(g, steel, 0, 0.026, s * (11.89 + i * 0.48), 33, 0.007, 0.012);
    const ropeZ = s * (sideLine + 0.062);
    for (let i = 0; i < 200; i++) {
      const x = (i - 99.5) / 8;
      const metres = goalLine - Math.abs(x);
      const m = metres < 2 ? red : metres < 6 ? gold : green;
      shape(ropes, floater, m, x, 0.034, ropeZ).rotation.z = Math.PI / 2;
    }
    rod(ropes, dark, V(-goalLine, 0.015, ropeZ), V(goalLine, 0.015, ropeZ), 0.024);
    for (const dir of [-1, 1]) {
      const x = s * (goalLine + 0.062);
      rod(ropes, dark, V(x, 0.015, dir * 1.58), V(x, 0.015, dir * sideLine), 0.024);
      for (let i = 0; i < 67; i++) {
        const z = 1.58 + ((i + 0.5) * (sideLine - 1.58)) / 67;
        shape(ropes, floater, z < 3.58 ? red : white, x, 0.031, dir * z).rotation.x = Math.PI / 2;
      }
    }
  }
  flatten(ropes);
  flatten(g);
  const stands = group(scene);
  const banner = graphic(2048, 154, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#07203a");
    bg.addColorStop(0.5, "#06467d");
    bg.addColorStop(1, "#07203a");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    for (const base of [0, 1350]) {
      for (let i = 0; i < 5; i++) {
        c.strokeStyle = ["#1382b7", "#08b7e8", "#5ff4df", "#0b82c4", "#1458b7"][i];
        c.lineWidth = 7 + i * 2;
        c.beginPath();
        c.moveTo(base - 12, 51 + i * 15);
        c.bezierCurveTo(base + 280, -75 + i * 5, base + 445, 174 + i * 2, base + 710, 51 + i * 15);
        c.stroke();
      }
    }
    c.font = "italic 900 78px Arial,sans-serif";
    c.fillStyle = "#f6fbff";
    c.textAlign = "center";
    c.fillText("WATER POLO", 1024, 106);
    c.fillStyle = "#51e6d3";
    c.fillRect(0, h - 5, w, 5);
  });
  const ad = new T.MeshBasicMaterial({ map: banner });
  for (const i of [-1, 0, 1]) box(stands, ad, i * 10.8, 0.497, -6.04, 10.8, 0.82, 0.16);
  for (let i = -6; i <= 5; i++) box(stands, steel, (i + 0.5) * 2.7, 0.58, -5.95, 0.022, 1.23, 0.032);
  for (const y of [0.105, 0.94, 1.18, 1.4]) rod(stands, steel, V(-16.2, y, -5.97), V(16.2, y, -5.97), 0.019);
  for (let i = 0; i < 5; i++) {
    box(stands, dark, 0, 0.5 + i * 0.38, -6.95 - i * 0.67, 33, 0.97, 0.74);
    box(stands, steel, 0, 1 + i * 0.38, -6.95 - i * 0.67, 33, 0.045, 0.74);
  }
  flatten(stands);
  const rng = randomGenerator(48);
  const crowd = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), paint(0xffffff), 3200);
  const matrix = new T.Object3D();
  let count = 0;
  function add(x, y, z, w, h, d, color, angle = 0) {
    matrix.position.set(x, y, z);
    matrix.scale.set(w, h, d);
    matrix.rotation.z = angle;
    matrix.updateMatrix();
    crowd.setMatrixAt(count, matrix.matrix);
    crowd.setColorAt(count++, new T.Color(color));
  }
  const shirts = [0x0060cb, 0xf5f2e7, 0x162036, 0xe3492c, 0x108eaf, 0xe1b15c, 0x153f79];
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 56; i++) {
      const x = (i - 27.5) * 0.56,
        y = 1.1 + j * 0.38,
        z = -7 - j * 0.67;
      add(x, y + 0.24, z - 0.1, 0.254, 0.36, 0.19, rng() < 0.5 ? 0x08539e : 0x2368a9);
      if (i % 12 === 0 || rng() < 0.1) continue;
      const skin = [0xb97954, 0x985434, 0xdaa883, 0xecbea2, 0x754028][Math.floor(rng() * 5)];
      const h = y + 0.57 + rng() * 0.14;
      const shirt = shirts[Math.floor(rng() * shirts.length)];
      add(x, h - 0.31, z + 0.1, 0.194, 0.28, 0.14, shirt, rng() * 0.2 - 0.1);
      add(x, h - 0.126, z + 0.124, 0.067, 0.088, 0.071, skin);
      add(x, h, z + 0.14, 0.108, 0.142, 0.112, skin);
      add(x, h + 0.077, z + 0.122, 0.112, 0.085, 0.12, rng() > 0.7 ? 0x865132 : 0x342329);
      for (const s of [-1, 1]) {
        const raised = rng() < 0.16;
        add(x + s * 0.157, h - 0.22, z + 0.102, 0.074, 0.106, 0.094, shirt, s * 0.24);
        add(
          x + s * 0.201,
          raised ? h - 0.084 : h - 0.375,
          z + 0.173,
          0.041,
          0.134,
          0.05,
          skin,
          (raised ? -1 : 1) * s * 0.23,
        );
        add(x + s * 0.174, raised ? h + 0.041 : h - 0.465, z + 0.245, 0.049, 0.12, 0.064, skin, -s * 0.54);
      }
    }
  crowd.count = count;
  stands.add(crowd);
  stands.position.z = -5.7;
  const back = group(scene);
  for (const dir of [-1, 1]) {
    const end = stands.clone();
    end.rotation.y = (-dir * Math.PI) / 2;
    end.position.set(dir * 10.4, 0, 0);
    end.scale.x = 0.74;
    scene.add(end);
  }
  const shade = new T.MeshBasicMaterial({
    color: 0x06284b,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  for (let i = -14; i <= 14; i++) {
    const shadow = box(back, shade, i * 1.12, 0.04, 13.2, 0.052, 0.003, 2.4);
    shadow.rotation.y = 0.23;
  }
  for (const z of [12.21, 12.4, 13.02]) box(back, shade, 0, 0.043, z, 28, 0.002, 0.058);
  box(back, shade, 0, 0.063, -11.4, 33, 0.004, 0.46);
  const firstRow = new T.MeshBasicMaterial({ color: 0x254967 });
  box(back, firstRow, 0, 0.88, -12.14, 33, 0.15, 0.86);
  flatten(back);
  const near = stands.clone();
  near.rotation.y = Math.PI;
  near.position.z = 6.12;
  scene.add(near);
  return near;
}
export function arena(scene, venue) {
  const sky = new T.HemisphereLight(0xfffaff, 0x71b9db, 1.54);
  scene.add(sky);
  const sun = new T.DirectionalLight(0xfff1de, 2.22);
  sun.position.set(-5, 9, 3);
  scene.add(sun);
  const rim = new T.DirectionalLight(0xc0eaff, 1.48);
  rim.position.set(4, 4, -7);
  scene.add(rim);
  scene.background = new T.Color(0x0d5792);
  venue.background = scene.background;
  venue.add(sky.clone(), sun.clone(), rim.clone());
  const near = deck(venue, scene);
  goal(scene, -1);
  const net = goal(scene, 1),
    update = water(scene, venue);
  return (state, review) => {
    near.visible = review;
    update(state);
    net(state.net);
  };
}
