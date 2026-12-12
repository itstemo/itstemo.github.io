// Coordinates in cm. Body-relative targets use +X right, +Y up, +Z forward.
// The six contacts per phrase are a practice model of the lead's steps.
const rad = Math.PI / 180,
  clamp = (x) => Math.min(1, Math.max(0, x)),
  ease = (x) => x * x * (3 - 2 * x),
  plus = (a, b) => a.map((x, i) => x + b[i]),
  minus = (a, b) => a.map((x, i) => x - b[i]),
  mul = (a, k) => a.map((x) => x * k),
  dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0),
  norm = (a) => Math.hypot(...a),
  unit = (a) => mul(a, 1 / (norm(a) || 1)),
  mix = (a, b, u) => plus(a, mul(minus(b, a), u)),
  spin = ([x, y, z], d) => [
    x * Math.cos(d * rad) + z * Math.sin(d * rad),
    y,
    z * Math.cos(d * rad) - x * Math.sin(d * rad),
  ];
function sample(keys, r) {
  let n = keys.findIndex((q) => q[0] > r);
  if (n <= 0) return keys[n === 0 ? 0 : keys.length - 1].slice(1);
  let a = keys[n - 1],
    b = keys[n],
    u = (r - a[0]) / (b[0] - a[0]);
  return mix(a.slice(1), b.slice(1), 0.45 * u + 0.55 * ease(u));
}

const contacts = [[], []],
  yawKeys = [],
  loadKeys = [],
  origins = [],
  strikes = [0, 1, 2, 4, 5, 6];
let baseYaw = 0,
  base = [0, 0, 0];
function makeSteps() {
  const simple = (len = 29) => [
    [-11, len, 0],
    [11, 0, 0],
    [-11, 0, 0],
    [11, -len, 0],
    [-11, 0, 0],
    [11, 0, 0],
  ];
  const cross = [
    [-10, 28, -8],
    [23, 1, -45],
    [9, -35, -88],
    [35, -17, -95],
    [23, 9, -157],
    [1, 8, -180],
  ];
  const rev = [
    [-9, 15, 5],
    [25, 20, 63],
    [5, 43, 90],
    [5, 12, 135],
    [16, -2, 175],
    [-6, -2, 180],
  ];
  // The leader starts turning before the foot lands. Keep the hand change,
  // hammerlock and single-hand turn on their own observed facing angles.
  const right = (one, two, three) => [
    [-8, 22, one],
    [-15, 0, two],
    [9, 4, three],
    [12, -23, 360],
    [-10, 0, 360],
    [12, 0, 360],
  ];
  const left = [
    [-16, 13, -46],
    [0, 25, -108],
    [14, 10, -182],
    [-7, 7, -306],
    [-12, -4, -354],
    [10, -4, -360],
  ];
  const half = (one, two, back) => [
    [-7, 22, one],
    [-14, 2, two],
    [9, 1, 180],
    [-11, back, 180],
    [11, 1, 180],
    [-11, 2, 180],
  ];
  const walk = [
    [-12, 22, -12],
    [0, 47, -42],
    [-32, 65, -60],
    [-37, 77, -138],
    [-29, 65, -180],
    [-47, 60, -180],
  ];
  const patterns = [
    simple(),
    cross,
    cross,
    left,
    cross,
    simple(),
    right(121, 248, 338),
    simple(21),
    simple(27),
    simple(23),
    right(96, 186, 283),
    rev,
    simple(20),
    right(62, 180, 279),
    simple(20),
    half(39, 131, 2),
    simple(0),
    half(95, 149, 15),
    simple(30),
    walk,
  ];
  for (let s = 0; s < 2; s++) contacts[s].push([-2, s ? 11 : -11, 0, 0, 0]);
  loadKeys.push([-1, 1]);
  yawKeys.push([-1, 0]);
  patterns.forEach((pattern, p) => {
    origins.push(baseYaw);
    let angle = baseYaw;
    for (let j = 0; j < 6; j++) {
      let [x, z, rot] = pattern[j],
        r = p * 8 + strikes[j],
        s = j % 2;
      const pos = plus(base, spin([x, 0, z], baseYaw));
      contacts[s].push([r, ...pos, baseYaw + rot]);
      if (j === 3 || j === 0) {
        loadKeys.push([r - 0.96, 1 - s]);
        yawKeys.push([r - 1.32, angle]);
      }
      loadKeys.push([r + 0.04, s]);
      angle = baseYaw + rot;
      yawKeys.push([r, angle]);
    }
    baseYaw = angle;
    base = mix(...contacts.map((a) => a.at(-1).slice(1, 4)), 0.5);
  });
}
makeSteps();
function foot(s, r) {
  const a = contacts[s],
    n = a.findIndex((q) => q[0] > r + 0.0001),
    i = n < 0 ? a.length : n,
    prev = a[i - 1] || a[0],
    next = a[i] || prev;
  let d = next[0] - r,
    u = clamp(1 - d / (next[0] - prev[0] > 2 ? 0.99 : 0.86)),
    f = mix(prev.slice(1, 4), next.slice(1, 4), ease(u));
  f[1] =
    Math.sin(u * Math.PI) * Math.min(11, 8 + norm(minus(next.slice(1, 4), prev.slice(1, 4))) * 0.1);
  let yaw = sample(yawKeys, r)[0];
  let angle = prev[4] + (next[4] - prev[4]) * ease(u);
  // Pivot on the supporting foot as the torso turns.
  angle = yaw + Math.max(-32, Math.min(32, angle - yaw));
  return { f, angle, next, prev, u };
}
// Two hand targets per key. Offsets are relative to shoulder height.
const poses = {
  o: [19, -34, 45],
  low: [22, -48, 39],
  wait: [26, -44, 17],
  free: [25, -56, 9],
  chest: [12, -17, 26],
  prep: [22, 9, 46],
  high: [17, 32, 46],
  across: [-13, 28, 41],
  side: [46, 19, 29],
  out: [47, -25, 25],
  halo: [3, 46, 3],
  temple: [21, 26, 13],
  neck: [21, 3, -6],
  crown: [18, 40, 4],
  back: [4, -40, -19],
  hip: [26, -42, -5],
  pass: [6, -40, -19],
  reach: [27, -6, 53],
  tap: [22, 15, 54],
  far: [-24, -21, 34],
  drop: [20, -16, 8],
  duck: [27, -45, 28],
  wide: [46, -7, 32],
};
const handKeys = [];
function arms(p, ...rows) {
  for (let [b, l, r] of rows) {
    const hand = (k, s) => {
      let [x, y, z] = poses[k] || k;
      return [x * s, y, z];
    };
    handKeys.push([p * 8 + b - 1, ...hand(l, -1), ...hand(r, 1)]);
  }
}
arms(
  0,
  [0, 'o', 'o'],
  [1, 'chest', 'o'],
  [2, 'o', 'low'],
  [3, 'chest', 'o'],
  [5, 'o', 'low'],
  [6, 'low', 'chest'],
  [7, 'o', 'o'],
);
arms(
  1,
  [0.15, 'prep', 'low'],
  [1, 'o', 'low'],
  [3, 'low', 'o'],
  [5, 'low', 'prep'],
  [6, 'low', 'high'],
  [6.75, 'low', 'across'],
  [7.7, 'low', 'prep'],
);
arms(
  2,
  [1, 'low', 'far'],
  [3, 'low', 'across'],
  [4, 'low', 'high'],
  [5, 'hip', 'high'],
  [5.6, 'out', 'side'],
  [6.2, 'high', 'high'],
  [6.9, 'across', 'prep'],
  [7.85, 'prep', 'chest'],
);
arms(
  3,
  [1, 'prep', 'chest'],
  [1.9, 'halo', 'prep'],
  [2.6, 'halo', 'high'],
  [2.95, 'crown', 'side'],
  [3.3, 'neck', 'halo'],
  [4.2, 'chest', 'temple'],
  [5.25, 'o', 'o'],
  [6.8, 'low', 'o'],
);
arms(
  4,
  [1, 'o', 'free'],
  [2, 'o', 'wait'],
  [3, 'o', 'wait'],
  [5, 'far', 'hip'],
  [6, 'chest', 'hip'],
  [7, 'o', 'wait'],
);
arms(
  5,
  [1, 'o', 'wait'],
  [3, 'prep', 'chest'],
  [4, 'across', 'chest'],
  [5, 'high', 'wait'],
  [5.9, 'side', 'wait'],
  [6.8, 'o', 'out'],
  [7.4, 'low', 'free'],
);
arms(
  6,
  [0.75, 'hip', 'hip'],
  [1.15, 'hip', 'hip'],
  [1.72, 'back', 'pass'],
  [2.15, 'hip', 'hip'],
  [2.95, 'wait', 'chest'],
  [4, 'wait', 'prep'],
  [5, 'wait', 'across'],
  [6, 'prep', 'high'],
  [7, 'reach', 'reach'],
);
arms(
  7,
  [1, 'o', 'o'],
  [2, 'o', 'chest'],
  [3, 'low', 'o'],
  [5, 'o', 'o'],
  [6, 'chest', 'chest'],
  [7, 'o', 'o'],
);
arms(
  8,
  [1, 'out', 'out'],
  [2, 'free', 'free'],
  [3, 'wait', 'wait'],
  [5, 'free', 'free'],
  [7, 'low', 'low'],
);
arms(
  9,
  [1, 'o', 'o'],
  [2, 'low', 'o'],
  [3, 'o', 'low'],
  [5, 'low', 'o'],
  [6, 'o', 'o'],
  [7, 'low', 'prep'],
);
arms(
  10,
  [0.6, 'low', 'prep'],
  [1, 'low', 'halo'],
  [1.55, 'hip', 'halo'],
  [2.2, 'back', 'crown'],
  [2.8, 'back', 'temple'],
  [3.5, 'back', 'prep'],
  [4, 'back', 'chest'],
  [5, 'back', 'o'],
  [7, 'back', 'o'],
);
arms(
  11,
  [1, 'back', 'o'],
  [2, 'back', 'reach'],
  [3, 'back', 'prep'],
  [3.75, 'hip', 'prep'],
  [4.5, 'free', 'across'],
  [5.4, 'wait', 'high'],
  [6.2, 'wait', 'side'],
  [7, 'wait', 'o'],
);
arms(
  12,
  [1, 'wait', 'low'],
  [2, 'wait', 'o'],
  [3, 'wait', 'prep'],
  [4, 'wait', 'prep'],
  [5, 'wait', 'across'],
  [5.8, 'wait', 'high'],
  [6.6, 'wait', 'side'],
  [7, 'wait', 'o'],
);
arms(
  13,
  [0.4, 'wait', 'prep'],
  [1, 'chest', 'halo'],
  [2, 'chest', 'crown'],
  [3, 'wait', 'temple'],
  [4, 'wait', 'prep'],
  [5, 'wait', 'across'],
  [5.8, 'wait', 'high'],
  [6.6, 'wait', 'side'],
  [7, 'o', 'o'],
);
arms(
  14,
  [1, 'o', 'o'],
  [2, 'chest', 'o'],
  [3, 'o', 'low'],
  [5, 'o', 'o'],
  [6, 'low', 'o'],
  [7, 'low', 'prep'],
);
arms(
  15,
  [0.5, 'low', 'prep'],
  [1, 'o', 'temple'],
  [2, 'chest', 'halo'],
  [2.35, 'chest', 'crown'],
  [2.8, 'neck', 'neck'],
  [4, 'neck', 'neck'],
  [5, 'neck', 'neck'],
  [7, 'neck', 'neck'],
);
arms(
  16,
  [0.05, 'temple', 'neck'],
  [0.45, 'halo', 'neck'],
  [1, 'crown', 'neck'],
  [1.55, 'neck', 'neck'],
  [2.6, 'chest', 'neck'],
  [3, 'chest', 'temple'],
  [3.65, 'chest', 'halo'],
  [4.25, 'chest', 'crown'],
  [4.95, 'wait', 'neck'],
  [6, 'free', 'drop'],
  [7, 'wait', 'wait'],
);
arms(
  17,
  [0.5, 'free', 'free'],
  [1, 'free', 'free'],
  [2, 'duck', 'duck'],
  [2.9, 'wide', 'wide'],
  [4, 'reach', 'reach'],
  [5, 'reach', 'reach'],
  [7, 'wide', 'wide'],
);
arms(
  18,
  [1, 'reach', 'reach'],
  [2, 'o', 'o'],
  [3, 'chest', 'chest'],
  [4, 'prep', 'prep'],
  [4.8, 'tap', 'tap'],
  [5.4, 'o', 'o'],
  [6.7, 'free', 'free'],
);
arms(
  19,
  [1, 'free', 'wait'],
  [2, 'wait', 'free'],
  [3, 'free', 'wait'],
  [5, 'wait', 'free'],
  [6, 'free', 'free'],
);
function hinge(a, b, pole, len) {
  const v = minus(b, a),
    dir = unit(v),
    bend = unit(minus(pole, mul(dir, dot(dir, pole))));
  return plus(mix(a, b, 0.5), mul(bend, Math.sqrt(Math.max(0, len * len - dot(v, v) / 4))));
}
function skeleton(r) {
  const yaw = sample(yawKeys, r)[0],
    load = sample(loadKeys, r)[0],
    feet = [foot(0, r), foot(1, r)],
    bend = sample(
      [
        [134, 0],
        [135, 0.18],
        [136, 0.8],
        [136.2, 1],
        [137, 0.68],
        [138, 0],
      ],
      r,
    )[0];
  const root = mix(feet[0].f, feet[1].f, 0.21 + load * 0.58);
  root[1] =
    88 -
    18 * bend -
    1.7 * Math.cos(2 * Math.PI * r) -
    Math.max(0, norm(minus(feet[1].f, feet[0].f)) - 30) * 0.11;
  const local = (p) => spin(p, yaw),
    torso = plus(root, local([0, 51 - 10 * bend, 3 + 26 * bend])),
    head = plus(torso, local([0, 21 - 5 * bend, 2 + 12 * bend]));
  const h = sample(handKeys, r);
  let sides = feet.map(({ f, angle }, s) => {
    const sign = s ? 1 : -1,
      shoulder = plus(torso, local([sign * 20, 0, 0])),
      hip = plus(root, local([sign * 10, 0, 0]));
    let target = h.slice(3 * s, 3 * s + 3);
    target[1] += Math.sin(r * Math.PI) * 1.7;
    // Straight interpolation between two comb positions can cut through the head.
    const wrist = plus(torso, local(target));
    const offset = minus(wrist, head);
    const hand = norm(offset) < 19 ? plus(head, mul(unit(offset), 19)) : wrist;
    const ankle = plus(f, [0, 6, 0]);
    const elbow = hinge(shoulder, hand, local([sign * 0.86, -1, target[2] < 0 ? -0.8 : -0.34]), 34);
    const knee = hinge(hip, ankle, spin([sign * 0.08, 0, 1], (yaw + angle) / 2), 44);
    return {
      hand,
      elbow,
      shoulder,
      hip,
      knee,
      ankle,
      toe: plus(f, spin([sign * 1, 3, 16], angle)),
    };
  });
  return { feet, root, torso, head, sides, yaw, load };
}
function footCue(p, b, spanish) {
  const key = [1, 2, 4].includes(p)
    ? 1
    : p === 11
      ? 2
      : p === 3
        ? 3
        : [6, 10, 13].includes(p)
          ? 4
          : p === 15
            ? 5
            : p === 16
              ? 6
              : p === 17
                ? 7
                : 0;
  const list = [
    [
      'Forward|Replace|In place|Back|Replace|In place',
      'forward|open left|clear line|rock back|turn left|face her',
      'step in|open right|clear line|turn right|pivot|face her',
      'step out|turn left|pivot|finish turn|replace|close',
      'step in|turn right|finish turn|back|replace|close',
      'step in|turn right|stop halfway|in place|in place|in place',
      'in place|in place|in place|in place|in place|in place',
      'bend knees|turn right|face her|rock back|replace|close',
    ],
    [
      'Adelante|Cambia peso|En tu sitio|Atrás|Cambia peso|En tu sitio',
      'adelante|abre a la izq.|deja paso|atrás|gira a la izq.|de frente',
      'entra|abre a la der.|deja paso|gira a la der.|pivota|de frente',
      'abre|gira a la izq.|pivota|termina|cambia peso|junta',
      'entra|gira a la der.|termina|atrás|cambia peso|junta',
      'entra|gira a la der.|media vuelta|en tu sitio|en tu sitio|en tu sitio',
      'en tu sitio|en tu sitio|en tu sitio|en tu sitio|en tu sitio|en tu sitio',
      'flexiona|gira a la der.|de frente|atrás|cambia peso|junta',
    ],
  ][Number(spanish)];
  return list[key].split('|')[strikes.indexOf(b)] || '';
}

export { skeleton, origins, strikes, footCue, spin, mix, plus, minus, rad };
