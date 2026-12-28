import * as T from "three";
import { V, paint, shape, oval, group, rod, flatten, graphic } from "./arena.js";
import { radius, skeleton, size } from "./motion.js";
const TAU = Math.PI * 2;
const up = V(0, 1, 0);
function profile(rows, segments = 22) {
  const vertices = [],
    faces = [],
    uv = [];
  for (let i = 0; i < rows.length; i++) {
    const [y, rx, rz, offset = 0] = rows[i];
    for (let j = 0; j <= segments; j++) {
      const a = (j * TAU) / segments,
        k = vertices.length / 3;
      vertices.push(rx * Math.sin(a), y, rz * Math.cos(a) + offset);
      uv.push(j / segments, i / (rows.length - 1));
      if (i && j) faces.push(k - segments - 2, k - segments - 1, k, k - segments - 2, k, k - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const normals = geo.getAttribute("normal");
  for (let row = 0; row < rows.length; row++) {
    const first = row * (segments + 1),
      last = first + segments;
    const normal = V()
      .fromBufferAttribute(normals, first)
      .add(V().fromBufferAttribute(normals, last))
      .normalize();
    for (const k of [first, last]) normals.setXYZ(k, normal.x, normal.y, normal.z);
  }
  return geo;
}
function limb(parent, skin, rows) {
  const mesh = shape(parent, profile(rows, 13), skin);
  return (a, b) => {
    const dir = b.clone().sub(a);
    mesh.scale.y = dir.length();
    mesh.quaternion.setFromUnitVectors(up, dir.normalize());
    mesh.position.copy(a);
  };
}
function arm(parent, skin, s) {
  const upper = limb(parent, skin, [
    [-0.14, 0.001, 0.001],
    [-0.07, 0.067, 0.067],
    [0.04, 0.086, 0.084],
    [0.22, 0.079, 0.076],
    [0.49, 0.065, 0.07],
    [0.68, 0.062, 0.065],
    [0.87, 0.046, 0.048],
    [1, 0.045, 0.045],
    [1.09, 0.025, 0.02],
  ]);
  const lower = limb(parent, skin, [
    [-0.14, 0.01, 0.01],
    [0, 0.048, 0.045],
    [0.24, 0.057, 0.055],
    [0.53, 0.046, 0.042],
    [0.9, 0.031, 0.029],
    [1, 0.032, 0.03],
  ]);
  const joint = oval(parent, skin, 0, 0, 0, 0.048, 0.048, 0.048);
  const hand = group(parent);
  oval(hand, skin, 0, 0, 0, 0.033, 0.033, 0.03);
  oval(hand, skin, 0, 0.048, 0, 0.045, 0.066, 0.023);
  function digit(points, width) {
    for (let i = 1; i < points.length; i++) {
      const r = width * (1 - 0.09 * i);
      rod(hand, skin, points[i - 1], points[i], r);
      oval(hand, skin, ...points[i].toArray(), r, r, r);
    }
  }
  for (let j = 0; j < 4; j++) {
    const len = [0.077, 0.091, 0.086, 0.07][j];
    const x = (j - 1.5) * 0.021;
    digit(
      [
        V(x, 0.073, 0),
        V(x * 1.35, 0.074 + len * 0.48, 0.011),
        V(x * 1.62, 0.074 + len * 0.8, 0.026),
        V(x * 1.77, 0.074 + len, 0.043),
      ],
      0.0114,
    );
  }
  digit(
    [
      V(-s * 0.024, 0.022, 0),
      V(-s * 0.049, 0.047, 0.009),
      V(-s * 0.069, 0.067, 0.027),
      V(-s * 0.079, 0.084, 0.045),
    ],
    0.016,
  );
  flatten(hand);
  return ({ shoulder, elbow, wrist, rotation }) => {
    upper(shoulder, elbow);
    lower(elbow, wrist);
    joint.position.copy(elbow);
    hand.position.copy(wrist);
    hand.quaternion.copy(rotation);
  };
}
function headModel(root, skin, cap, trim, number, beard, white) {
  const head = group(root);
  const hair = paint(0x3a2920),
    eye = paint(0x271c1b),
    lip = paint(0x763729);
  shape(
    head,
    profile([
      [-0.106, 0.026, 0.031, 0.048],
      [-0.095, 0.049, 0.048, 0.045],
      [-0.075, 0.072, 0.062, 0.025],
      [-0.052, 0.079, 0.075, 0.016],
      [-0.021, 0.094, 0.095, 0.006],
      [-0.006, 0.095, 0.097, 0.002],
      [0.01, 0.094, 0.094],
      [0.024, 0.095, 0.103],
      [0.066, 0.092, 0.094],
      [0.1, 0.07, 0.07],
      [0.127, 0, 0],
    ]),
    skin,
  );
  if (beard)
    shape(
      head,
      profile([
        [-0.111, 0.03, 0.046, 0.046],
        [-0.096, 0.058, 0.054, 0.043],
        [-0.073, 0.078, 0.071, 0.021],
        [-0.059, 0.081, 0.079, 0.014],
        [-0.046, 0.082, 0.08, 0.008],
      ]),
      hair,
    );
  const whites = paint(0xdbbaa0);
  shape(
    head,
    profile(
      [
        [-0.036, 0.01, 0.011, 0.1],
        [-0.027, 0.017, 0.02, 0.106],
        [-0.017, 0.012, 0.02, 0.103],
        [0.005, 0.009, 0.012, 0.099],
        [0.024, 0.014, 0.006, 0.097],
      ],
      14,
    ),
    skin,
  );
  oval(head, lip, 0, -0.059, 0.093, 0.028, 0.005, 0.007);
  oval(head, eye, 0, -0.058, 0.098, 0.022, 0.0025, 0.003);
  rod(head, trim, V(-0.058, -0.1, 0.021), V(0.058, -0.1, 0.021), 0.006);
  const badge = graphic(96, 112, (c, w, h) => {
    c.fillStyle = white ? "#102446" : "white";
    c.font = "900 96px Arial,sans-serif";
    c.textAlign = "center";
    c.fillText(number, w / 2, 90);
  });
  const label = new T.MeshBasicMaterial({ map: badge, alphaTest: 0.32, side: T.DoubleSide });
  const capShape = shape(
    head,
    profile([
      [-0.071, 0.079, 0.068, -0.052],
      [-0.02, 0.101, 0.085, -0.037],
      [0.035, 0.111, 0.117, -0.004],
      [0.065, 0.105, 0.11, -0.005],
      [0.095, 0.092, 0.095, -0.008],
      [0.125, 0.055, 0.056, -0.01],
      [0.136, 0, 0, -0.01],
    ]),
    cap,
  );
  capShape.rotation.x = -0.07;
  for (const s of [-1, 1]) {
    oval(head, whites, s * 0.036, 0.002, 0.091, 0.016, 0.006, 0.005);
    oval(head, eye, s * 0.034, 0.002, 0.096, 0.006, 0.006, 0.003);
    oval(head, eye, s * 0.038, 0.007, 0.092, 0.017, 0.002, 0.004);
    oval(head, lip, s * 0.011, -0.033, 0.114, 0.004, 0.002, 0.003);
    rod(head, trim, V(s * 0.082, 0.057, 0.072), V(s * 0.037, 0.047, 0.106), 0.003);
    rod(head, trim, V(s * 0.037, 0.047, 0.106), V(0, 0.044, 0.112), 0.003);
    const seam = [
      V(s * 0.085, 0.062, 0.068),
      V(s * 0.078, 0.095, 0.045),
      V(s * 0.044, 0.129, 0.013),
      V(s * 0.026, 0.134, -0.027),
      V(s * 0.054, 0.109, -0.074),
      V(s * 0.082, 0.071, -0.081),
    ];
    for (let n = 1; n < seam.length; n++) rod(head, trim, seam[n - 1], seam[n], 0.0026);
    const brow = oval(head, hair, s * 0.039, 0.018, 0.095, 0.022, 0.0042, 0.006);
    brow.rotation.z = s * 0.16;
    rod(head, trim, V(s * 0.096, 0.041, 0.046), V(s * 0.058, -0.1, 0.021), 0.007);
    oval(head, cap, s * 0.097, -0.02, -0.007, 0.019, 0.06, 0.053);
    oval(head, trim, s * 0.112, -0.017, -0.004, 0.012, 0.042, 0.04);
    oval(head, cap, s * 0.119, -0.017, -0.004, 0.009, 0.035, 0.034);
    for (let i = 0; i < 5; i++)
      oval(
        head,
        hair,
        s * 0.129,
        -0.017 + 0.017 * Math.cos((i * TAU) / 5),
        -0.004 + 0.017 * Math.sin((i * TAU) / 5),
        0.002,
        0.004,
        0.004,
      );
    const numberPatch = shape(head, new T.PlaneGeometry(0.075, 0.078), label, s * 0.107, 0.068, -0.006);
    numberPatch.rotation.order = "YXZ";
    numberPatch.rotation.y = (s * Math.PI) / 2;
    numberPatch.rotation.x = -0.42;
  }
  flatten(head);
  return head;
}
export function athlete(scene, index, { white, skin: tone, cap: number }) {
  const keep = number === 1;
  const root = group(scene);
  root.scale.setScalar(size);
  const skin = paint(tone, 0x80766b, 82);
  skin.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 poolPos;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\n poolPos=(modelMatrix*vec4(transformed,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 poolPos;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
    float poolY=poolPos.y;
    float caustic=sin(poolPos.x*17.+sin(poolPos.y*21.))+cos(poolPos.z*18.+sin(poolPos.x*13.+poolY*10.));
    outgoingLight+=vec3(.075,.16,.205)*exp(-abs(poolY)*6.)*(.75+.42*smoothstep(.35,1.8,caustic));
    outgoingLight=mix(outgoingLight,vec3(.007,.22,.33),.82*smoothstep(0.,.78,-poolY));
    #include <opaque_fragment>
  `,
      );
  };
  const cap = paint(keep ? 0xe71922 : white ? 0xfefeff : 0x092885, 0x414858, 24);
  const trim = paint(keep === white ? 0xfbfafa : 0x142965);
  const dark = paint(white ? 0x152c51 : 0x091b40);
  const torso = group(root);
  shape(
    torso,
    profile([
      [-0.6, 0.105, 0.092],
      [-0.51, 0.145, 0.116],
      [-0.37, 0.134, 0.099],
      [-0.28, 0.148, 0.106],
      [-0.18, 0.181, 0.12],
      [-0.12, 0.204, 0.128],
      [-0.085, 0.211, 0.144],
      [-0.035, 0.225, 0.148],
      [0, 0.226, 0.138],
      [0.045, 0.176, 0.108],
      [0.075, 0.083, 0.073],
      [0.141, 0.07, 0.063],
    ]),
    skin,
  );
  for (const i of [-1, 1]) {
    oval(torso, skin, i * 0.201, 0.003, 0, 0.091, 0.087, 0.094);
    const trap = oval(torso, skin, i * 0.103, 0.044, -0.01, 0.119, 0.047, 0.073);
    trap.rotation.z = -i * 0.29;
    const collar = oval(torso, skin, i * 0.095, 0.017, 0.106, 0.08, 0.011, 0.009);
    collar.rotation.z = i * 0.13;
    collar.rotation.y = i * 0.26;
  }
  oval(torso, dark, 0, -0.519, 0, 0.168, 0.126, 0.131);
  flatten(torso);
  const head = headModel(root, skin, cap, trim, number, index === 1 || index === 2 || index === 7, white);
  const arms = [arm(root, skin, -1), arm(root, skin, 1)];
  const legs = [-1, 1].map((s) => {
    const thigh = limb(torso, skin, [
      [-0.07, 0.059, 0.054],
      [0.11, 0.092, 0.1],
      [0.62, 0.074, 0.072],
      [1, 0.053, 0.054],
    ]);
    const shin = limb(torso, skin, [
      [-0.1, 0.02, 0.02],
      [0, 0.055, 0.053],
      [0.3, 0.063, 0.071],
      [0.94, 0.035, 0.034],
      [1, 0.026, 0.026],
    ]);
    const foot = oval(torso, skin, 0, 0, 0, 0.047, 0.125, 0.043);
    return (phase, swim, a) => {
      const hip = V(s * 0.089, -0.56, 0);
      const knee = V(s * (0.154 + 0.056 * Math.cos(phase)), -0.907, 0.1 + 0.114 * Math.sin(phase));
      const ankle = V(s * (0.125 + 0.09 * Math.sin(phase)), -1.23, -0.104 + 0.21 * Math.cos(phase));
      const set = Math.max(a.shield, a.guard);
      if (set) {
        const drive = a.shield ? s === -1 : s === 1;
        const forward = drive ? 0.18 + 0.19 * a.reverse : 0.042;
        const sweep = Math.cos(phase);
        const lift = Math.sin(phase);
        knee.lerp(V(s * (0.234 + 0.041 * lift), drive ? -0.71 : -0.807, forward * 0.76 + 0.067), set);
        ankle.lerp(
          V(
            s * (0.14 + 0.136 * sweep) - 0.102 * a.slide,
            drive ? -0.963 + 0.117 * lift : -1.12 + 0.043 * lift,
            forward + 0.136 * lift - 0.11,
          ),
          set,
        );
        knee.sub(hip).setLength(0.372).add(hip);
        ankle.sub(knee).setLength(0.372).add(knee);
      }
      const kick = s * Math.sin(phase * 1.86);
      knee.lerp(V(s * 0.089, -0.917, kick * 0.084), swim);
      ankle.lerp(V(s * 0.093, -1.286, s * 0.193 * Math.sin(phase * 1.86 - 0.82) - 0.06), swim);
      thigh(hip, knee);
      shin(knee, ankle);
      foot.position.copy(ankle);
      foot.position.y -= 0.088;
      foot.rotation.x = 0.39;
    };
  });
  return (a) => {
    const pose = skeleton(a);
    root.position.set(a.x, pose.y, a.z);
    root.rotation.y = a.turn;
    torso.rotation.copy(pose.body);
    head.position.copy(pose.head);
    head.rotation.copy(pose.gaze);
    for (let i = 0; i < 2; i++) {
      arms[i](pose.arms[i]);
      legs[i](a.phase + i * Math.PI * (1 - a.swim), a.swim, a);
    }
  };
}
export function ballModel(scene) {
  const map = graphic(768, 384, (c, w, h) => {
    c.fillStyle = "#ffdc0f";
    c.fillRect(0, 0, w, h);
    for (let i = -1; i <= 5; i++) {
      c.beginPath();
      for (let j = 0; j <= 128; j++) {
        const t = j / 128,
          x = (i * w) / 5 + Math.sin(2 * Math.PI * t) * 51;
        if (!j) c.moveTo(x, 0);
        else c.lineTo(x, h * t);
      }
      c.strokeStyle = "#192d72";
      c.lineWidth = 15;
      c.stroke();
      c.strokeStyle = "#051a46";
      c.lineWidth = 4;
      c.stroke();
    }
    c.fillStyle = "#df9313";
    for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) c.fillRect(x, y, 1.8, 1.8);
  });
  const mat = paint(0xffffff, 0x38311b, 42);
  mat.map = map;
  mat.emissive = new T.Color(0x462e00);
  return shape(scene, new T.SphereGeometry(radius, 40, 28), mat);
}
