import {
  Scene,
  Mesh,
  Vector3,
  OrthographicCamera,
  WebGLRenderer,
  SphereGeometry,
  CylinderGeometry,
  MeshStandardMaterial,
  DirectionalLight,
  HemisphereLight,
  RingGeometry,
  MeshBasicMaterial,
  DoubleSide,
  BufferGeometry,
  Float32BufferAttribute,
  PointsMaterial,
  Points,
  Line,
  LineBasicMaterial,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { rad, mix, plus, spin, skeleton } from './motion';

export function studio(canvas, ink, refresh) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(864, 1152, false);
  const camera = new OrthographicCamera(-126, 126, 168, -168, 1, 1800);
  const scene = new Scene(),
    controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.7;
  controls.maxZoom = 2.5;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI * 0.54;
  const sun = new DirectionalLight(ink.resolve('white'), 2.1);
  sun.position.set(140, 300, 280);
  scene.add(sun, new HemisphereLight(ink.resolve('white'), ink.resolve('cloth'), 1.5));
  const material = (color) => new MeshStandardMaterial({ color, roughness: 0.65 });
  const cloth = material(ink.resolve('cloth')),
    trim = material(ink.resolve('grid')),
    ivory = material(ink.resolve('white'));
  const v = (p) => new Vector3(p[0], p[1], -p[2]);
  const up = new Vector3(0, 1, 0);
  const sphere = new SphereGeometry(1, 24, 16);
  function mesh(shape, mat) {
    const m = new Mesh(shape, mat);
    scene.add(m);
    return m;
  }
  function joint(mat, x, y = x, z = x) {
    const m = mesh(sphere, mat);
    m.scale.set(x, y, z);
    return (p, yaw = 0, visible = true) => {
      m.visible = visible;
      m.position.copy(v(p));
      m.rotation.y = -rad * yaw;
    };
  }
  function bone(mat, start, end, depth = 1) {
    const m = mesh(new CylinderGeometry(end, start, 1, 20), mat);
    return (a, b, yaw = 0, visible = true) => {
      m.visible = visible;
      const d = v(b).sub(v(a));
      m.position.copy(v(mix(a, b, 0.5)));
      m.scale.set(1, d.length(), depth);
      m.quaternion.setFromUnitVectors(up, d.normalize());
      m.rotateY(-yaw * rad);
    };
  }
  const shirt = cloth.clone();
  const hips = joint(trim, 16, 11, 10),
    body = bone(shirt, 13, 20, 0.59),
    collar = joint(ivory, 20, 7, 11),
    neck = bone(cloth, 6, 5),
    head = joint(ivory, 10, 13, 11),
    nose = joint(cloth, 2.4, 3, 3);
  const grid = [];
  for (let x = -300; x <= 300; x += 20) for (let z = -300; z <= 300; z += 20) grid.push(x, 0, z);
  const floor = new Points(
    new BufferGeometry().setAttribute('position', new Float32BufferAttribute(grid, 3)),
    new PointsMaterial({ size: 2.5, color: ink.resolve('grid'), sizeAttenuation: false }),
  );
  scene.add(floor);
  const shadow = joint(material(ink.resolve('shadow')), 40, 0.35, 28);

  const limbs = ink.colors.map((color) => {
    const side = material(color),
      shoulder = joint(side, 7),
      upper = bone(side, 6, 4.5),
      elbow = joint(trim, 4.9),
      lower = bone(side, 5, 3.5),
      palm = joint(side, 5.5, 6, 5);
    const thigh = bone(trim, 8, 6),
      knee = joint(side, 6.2),
      shin = bone(side, 5.6, 3.6),
      shoe = joint(side, 5.8, 5, 13),
      heel = joint(trim, 5.6, 2, 12);

    const ring = mesh(
      new RingGeometry(15, 16.5, 48),
      new MeshBasicMaterial({ color, side: DoubleSide, transparent: true }),
    );
    ring.rotation.x = -Math.PI / 2;
    const trail = new Line(
      new BufferGeometry().setAttribute(
        'position',
        new Float32BufferAttribute(new Float32Array(3 * 14), 3),
      ),
      new LineBasicMaterial({ color, transparent: true, opacity: 0.68 }),
    );
    trail.frustumCulled = false;
    scene.add(trail);
    return (pose, i, history, detail) => {
      const a = pose.sides[i],
        f = pose.feet[i];
      shoulder(a.shoulder);
      upper(a.shoulder, a.elbow);
      elbow(a.elbow);
      lower(a.elbow, a.hand);
      palm(a.hand);
      thigh(a.hip, a.knee, 0, !detail);
      knee(a.knee, 0, !detail);
      shin(a.knee, a.ankle, 0, !detail);
      const center = plus(f.f, spin([0, 5, 6], f.angle));
      shoe(center, f.angle, !detail);
      heel(plus(center, [0, -3, 0]), f.angle, !detail);
      ring.visible = !detail;
      ring.position.set(center[0], 0.6, -center[2]);
      ring.material.opacity = (i ? pose.load : 1 - pose.load) * 0.9;
      const attribute = trail.geometry.attributes.position;
      history.forEach((sample, k) => {
        const [x, y, z] = sample.sides[i].hand;
        attribute.setXYZ(k, x, y, -z);
      });
      attribute.needsUpdate = true;
    };
  });
  const target = new Vector3();
  let drawing = false;
  controls.addEventListener('change', () => {
    if (!drawing) refresh();
  });
  function reset(degrees, detail) {
    drawing = true;
    camera.position.copy(controls.target).add(v(spin([0, 155, -445], degrees)));
    zoom(detail);
    controls.update();
    drawing = false;
  }
  function zoom(detail) {
    camera.zoom = detail ? 1.58 : 1;
    camera.updateProjectionMatrix();
  }
  function rotate() {
    const offset = camera.position
      .clone()
      .sub(controls.target)
      .applyAxisAngle(up, -Math.PI / 2);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }
  function draw(pose, r, detail) {
    drawing = true;
    const { root, torso, yaw } = pose;
    target.copy(v(detail ? plus(torso, [0, -4, 0]) : [root[0], 89, root[2]]));
    camera.position.add(target).sub(controls.target);
    controls.target.copy(target);
    controls.update();
    hips(root, yaw);
    body(root, torso, yaw);
    collar(torso, yaw);
    neck(torso, pose.head);
    head(pose.head, yaw);
    nose(plus(pose.head, spin([0, -1, 10], yaw)));
    shadow([root[0], 0.1, root[2]], 0, !detail);
    floor.visible = !detail;
    // See the far arm through the shirt during hand changes behind the back.
    shirt.transparent = detail;
    shirt.opacity = detail ? 0.46 : 1;
    shirt.depthWrite = !detail;
    const history = Array.from({ length: 14 }, (_, i) => skeleton(r - i * 0.05));
    limbs.forEach((update, i) => update(pose, i, history, detail));
    renderer.render(scene, camera);
    drawing = false;
    return pose.sides.map(({ hand }) => {
      const p = v(hand).project(camera);
      return Math.abs(p.x) > 0.94 || Math.abs(p.y) > 0.91
        ? null
        : [288 * (1 + p.x), 384 * (1 - p.y)];
    });
  }
  return { draw, rotate, reset, zoom };
}
