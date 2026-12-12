import { skeleton, rad, spin, plus, minus, mix, strikes } from './motion';

// Shared 576 × 768 drawing area matches the lesson film, including in full screen.
export function diagrams(canvas, es) {
  const c = canvas.getContext('2d');
  c.scale(1.5, 1.5);
  const css = getComputedStyle(canvas);
  const token = (name) => css.getPropertyValue('--salsa-' + name).trim();
  // Canvas colors are resolved on a real element, including light-dark() tokens.
  function resolve(name) {
    canvas.style.color = token(name);
    return css.color;
  }
  const left = resolve('left'),
    right = resolve('right'),
    white = resolve('white'),
    dark = resolve('stage'),
    grid = resolve('grid');
  const colors = [left, right],
    labels = es ? ['I', 'D'] : ['L', 'R'];
  function circle([x, y], r, color, width = 0) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    if (width) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function mark(pt, value, color, r = 21) {
    circle(pt, r + 2, dark);
    circle(pt, r, color);
    c.font = '800 ' + Math.round(r * 1.19) + 'px sans-serif';
    c.fillStyle = dark;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(value, pt[0], pt[1] + 1);
  }
  function line(from, to, color, w = 3) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(...from);
    c.lineTo(...to);
    c.stroke();
  }
  function arrow(a, b, color) {
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]);
    line(a, b, color);
    for (const n of [-0.58, 0.58])
      line(b, [b[0] - 14 * Math.cos(d + n), b[1] - 14 * Math.sin(d + n)], color);
  }
  function clear() {
    c.clearRect(0, 0, 576, 768);
  }
  function video(move, beat, r, section) {
    const phase = r - section * 8 - beat;
    if (beat === 8) return;
    // Between observed positions, ease the ring along the guiding hand.
    // Break the path where the grip disappears or changes abruptly.
    const point = move.hands[beat],
      next = move.hands[beat + 1];
    const u = Math.max(0, Math.min(1, phase));
    if (point && phase > -0.1) {
      const follow = next && Math.hypot(...minus(next, point)) < 155;
      const focus = follow ? mix(point, next, u) : point;
      c.save();
      c.globalAlpha = follow ? 1 : Math.max(0, 1 - u * 1.8);
      circle(focus, 30, dark, 6);
      circle(focus, 30, white, 3);
      circle(focus, 34 + u * 12, white, 1);
      c.restore();
    } else if (section === 0 && beat === 0 && phase < -0.1) {
      circle([256, 355], 33, dark, 5);
      circle([256, 355], 33, white, 3);
    }
    // Sparse observed ankle locations. Do not draw through partner occlusions.
    const j = strikes.indexOf(beat),
      q = move.steps[j];
    if (!q) return;
    if (phase < -0.05) return;
    if (phase > 0.73) return;
    const side = j % 2,
      tag = [Math.min(544, Math.max(32, q[0])), q[1] - 60];
    c.save();
    c.globalAlpha = Math.min(1, (0.73 - phase) * 5);
    line(tag, q, dark, 6);
    line(tag, q, colors[side], 3);
    circle(q, 7, colors[side]);
    mark(tag, beat + 1, colors[side], 24);
    c.restore();
  }
  function shoe(point, angle, side, opacity, ghost) {
    c.save();
    c.translate(...point);
    c.rotate(angle * rad);
    c.scale(side ? 1.25 : -1.25, 1.25);
    c.globalAlpha = opacity;
    const path = new Path2D(
      'M -18 -46 C -22 -85 23 -79 23 -46 C 23 -22 17 -14 16 2 Q 2 11 -12 3 C -11 -16 -18 -25 -18 -46 Z M -12 10 Q 1 16 16 9 L 15 21 Q 3 31 -12 23 Z',
    );
    if (ghost) {
      c.setLineDash([6, 6]);
      c.lineWidth = 3;
      c.strokeStyle = colors[side];
      c.stroke(path);
    } else {
      c.fillStyle = colors[side];
      c.fill(path);
    }
    c.restore();
  }
  function floor(pose, origin, beat, r, section) {
    // Keep the floor fixed within a figure so an in-place transfer reads as a step.
    const start = skeleton(section * 8 - 1),
      finish = skeleton(section * 8 + 6);
    const center = mix(
      mix(start.feet[0].f, start.feet[1].f, 0.5),
      mix(finish.feet[0].f, finish.feet[1].f, 0.5),
      0.5,
    );
    const anchor = beat === 8 ? pose.root : center;
    const map = (p) => {
      const [x, , z] = spin(minus(p, anchor), -origin);
      return [288 + 5 * x, 386 - 5 * z];
    };
    for (let y = 125; y < 640; y += 50)
      for (let x = 38; x < 576; x += 50) circle([x, y], 1.6, grid);
    const { feet, yaw } = pose;
    const live = beat === 8 ? -1 : strikes.indexOf(beat === 3 || beat === 7 ? beat - 1 : beat) % 2;
    const phase = Math.max(0, r - section * 8 - beat),
      strike = strikes.includes(beat);
    const nextSide = feet[0].next[0] < feet[1].next[0] ? 0 : 1;
    const next = feet[nextSide].next;
    const from = map(feet[nextSide].f),
      to = map(next.slice(1, 4));
    if (
      next[0] < (section + 1) * 8 &&
      next[0] > r &&
      Math.hypot(to[0] - from[0], to[1] - from[1]) > 40
    ) {
      shoe(to, next[4] - origin, nextSide, 0.63, true);
      arrow(mix(from, to, 0.13), mix(from, to, 0.83), colors[nextSide]);
    }
    const facing = spin([0, 0, 1], yaw - origin);
    arrow(
      [230 - facing[0] * 23, 65 + facing[2] * 23],
      [230 + facing[0] * 23, 65 - facing[2] * 23],
      white,
    );
    c.fillStyle = white;
    c.font = '600 32px sans-serif';
    c.textAlign = 'left';
    c.fillText(es ? 'Frente' : 'Facing', 275, 75);
    for (const s of live === 0 ? [1, 0] : [0, 1]) {
      const { f, angle } = feet[s],
        pos = map(f),
        mid = map(plus(f, spin([0, 0, 6], angle)));
      const active = s === live;
      if (active && strike) {
        const pulse = Math.min(1, phase / 0.9);
        c.save();
        c.globalAlpha = 0.85 - 0.63 * pulse;
        circle(mid, 60 + pulse * 28, colors[s], 4);
        c.restore();
      }
      shoe(pos, angle - origin, s, active ? 1 : 0.48, false);
      mark(
        mid,
        active && strike ? beat + 1 : labels[s],
        active ? white : colors[s],
        active ? 27 : 20,
      );
    }
  }
  function hands(points) {
    for (let i = 0; i < 2; i++) {
      const pt = points[i],
        other = points[1 - i];
      if (!pt) continue;
      let tag = [...pt];
      if (other && Math.hypot(pt[0] - other[0], pt[1] - other[1]) < 47) tag[0] += i ? 24 : -24;
      mark(tag, labels[i], colors[i], 21);
    }
  }
  // The lightweight projection also works on devices with WebGL disabled.
  function fallback(pose, angle, zoom) {
    const project = (p) => {
      const [x, y, z] = spin(minus(p, zoom ? pose.torso : pose.root), -angle),
        k = zoom ? 3.45 : 2.3;
      return [288 + k * x, 390 - k * (0.95 * y + 0.31 * z)];
    };
    const segment = (a, b, w, color) => line(project(a), project(b), color, w);
    segment(pose.torso, pose.head, 12, white);
    circle(project(pose.head), zoom ? 39 : 27, white);
    segment(pose.root, pose.torso, 18, white);
    for (let key of ['hip', 'shoulder']) segment(pose.sides[0][key], pose.sides[1][key], 15, white);
    pose.sides.forEach((a, s) => {
      segment(a.shoulder, a.elbow, 13, colors[s]);
      segment(a.elbow, a.hand, 12, colors[s]);
      if (!zoom) {
        segment(a.hip, a.knee, 16, colors[s]);
        segment(a.knee, a.ankle, 13, colors[s]);
        segment(a.ankle, a.toe, 17, colors[s]);
      }
    });
    return pose.sides.map((s) => project(s.hand));
  }
  return { video, clear, floor, hands, fallback, colors, resolve };
}
