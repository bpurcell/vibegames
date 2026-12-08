import * as THREE from "./vendor/three.module.js";
import { axis } from "./model.mjs";
export function createView(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x101d1a, 1);
  host.prepend(renderer.domElement);
  renderer.domElement.setAttribute(
    "aria-label",
    "Three-dimensional remaining wood. Drag to orbit, scroll to zoom.",
  );
  renderer.domElement.tabIndex = 0;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(35, 1, 1, 5000);
  scene.add(new THREE.HemisphereLight(0xffedd4, 0x3d6457, 2.6));
  const light = new THREE.DirectionalLight(0xffd9aa, 3);
  light.position.set(100, 180, 100);
  scene.add(light);
  const rim = new THREE.DirectionalLight(0xb9d0c5, 1.5);
  rim.position.set(-150, 0, -150);
  scene.add(rim);
  const root = new THREE.Group(),
    spindle = new THREE.Group(),
    body = new THREE.Group();
  scene.add(root);
  root.add(spindle);
  spindle.add(body);
  const markerRoot = new THREE.Group();
  body.add(markerRoot);
  let shape = null,
    stock = null,
    blank = null,
    cut = null,
    showGhost = true,
    showAxes = true,
    spin = false,
    phase = 0,
    yaw = 0.55,
    pitch = 0.3,
    zoom = 1,
    last = 0;
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  function dispose(group) {
    while (group.children.length) {
      const o = group.children.pop();
      o.traverse((x) => {
        x.geometry?.dispose();
        if (x.material && x.material !== mat) x.material.dispose();
      });
      o.parent = null;
    }
  }
  function line(points, color, opacity = 1) {
    const g = new THREE.BufferGeometry().setFromPoints(
        points.map((p) => new THREE.Vector3(...p)),
      ),
      m = new THREE.LineBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
      });
    return new THREE.Line(g, m);
  }
  function rebuild(b, cuts, selected) {
    blank = b;
    cut = cuts[selected];
    root.position.set(0, 0, -b.length / 2);
    dispose(markerRoot);
    if (stock) {
      body.remove(stock);
      dispose(stock);
    }
    stock = new THREE.Group();
    body.add(stock);
    let geometry =
      b.shape === "round"
        ? new THREE.CylinderGeometry(b.size / 2, b.size / 2, b.length, 48)
        : new THREE.BoxGeometry(b.size, b.length, b.size);
    geometry.rotateX(Math.PI / 2);
    geometry.translate(0, 0, b.length / 2);
    const ghost = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({
        color: 0xc9e4c8,
        transparent: true,
        opacity: 0.045,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    stock.add(ghost);
    stock.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(geometry),
        new THREE.LineBasicMaterial({
          color: 0x8caa91,
          transparent: true,
          opacity: 0.27,
        }),
      ),
    );
    stock.visible = showGhost;
    markerRoot.add(
      line(
        [
          [0, 0, -15],
          [0, 0, b.length + 15],
        ],
        0x81be96,
        0.7,
      ),
    );
    cuts.forEach((c, i) => {
      if (!c.enabled && i !== selected) return;
      const color = i === selected ? 0xffa45d : 0x829eae;
      const u = axis(b, c).u;
      const l = line(
        [
          [c.ax - u[0] * 10, c.ay - u[1] * 10, -u[2] * 10],
          [c.bx + u[0] * 10, c.by + u[1] * 10, b.length + u[2] * 10],
        ],
        color,
        i === selected ? 1 : 0.5,
      );
      l.userData.other = i !== selected;
      markerRoot.add(l);
      for (const [x, y, z] of [
        [c.ax, c.ay, 0],
        [c.bx, c.by, b.length],
      ]) {
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(i === selected ? 2 : 1.2, 12, 8),
          new THREE.MeshBasicMaterial({ color }),
        );
        ball.position.set(x, y, z);
        ball.userData.other = i !== selected;
        markerRoot.add(ball);
      }
    });
    markerRoot.children.forEach((o) => {
      if (o.userData.other) o.visible = showAxes;
    });
    if (cut) {
      const a = axis(b, cut);
      spindle.position.set(cut.ax, cut.ay, 0);
      body.position.set(-cut.ax, -cut.ay, 0);
      spindle.quaternion.setFromAxisAngle(new THREE.Vector3(...a.u), phase);
    }
    render();
  }
  function mesh(positions) {
    if (shape) {
      body.remove(shape);
      shape.geometry.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    const colors = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i],
        y = positions[i + 1],
        z = positions[i + 2],
        grain = Math.sin(
          Math.hypot(x + 8, y - 4) * 2.2 + Math.sin(z * 0.035) * 0.8,
        );
      const f = 0.87 + 0.075 * grain + 0.025 * Math.sin(z * 0.11 + x * 1.8);
      colors[i] = 0.73 * f;
      colors[i + 1] = 0.43 * f;
      colors[i + 2] = 0.2 * f;
    }
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    shape = new THREE.Mesh(geo, mat);
    body.add(shape);
    render();
  }
  function render() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const d = (blank?.length || 220) * 2.05 * zoom;
    camera.position.set(
      Math.cos(yaw) * Math.cos(pitch) * d,
      Math.sin(pitch) * d,
      Math.sin(yaw) * Math.cos(pitch) * d,
    );
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  let dragging = false,
    px = 0,
    py = 0;
  renderer.domElement.addEventListener("pointerdown", (e) => {
    dragging = true;
    px = e.clientX;
    py = e.clientY;
    renderer.domElement.setPointerCapture(e.pointerId);
  });
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    yaw -= (e.clientX - px) * 0.007;
    pitch = Math.max(-1.3, Math.min(1.3, pitch + (e.clientY - py) * 0.007));
    px = e.clientX;
    py = e.clientY;
    render();
  });
  for (const evt of ["pointerup", "pointercancel"])
    renderer.domElement.addEventListener(evt, () => (dragging = false));
  renderer.domElement.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom = Math.max(0.55, Math.min(2.5, zoom * Math.exp(e.deltaY * 0.001)));
      render();
    },
    { passive: false },
  );
  renderer.domElement.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      yaw += e.key === "ArrowLeft" ? -0.1 : e.key === "ArrowRight" ? 0.1 : 0;
      pitch = Math.max(
        -1.3,
        Math.min(
          1.3,
          pitch +
            (e.key === "ArrowUp" ? 0.1 : e.key === "ArrowDown" ? -0.1 : 0),
        ),
      );
      render();
    }
  });
  new ResizeObserver(render).observe(host);
  function animate(now) {
    if (spin && cut && blank && !document.hidden) {
      phase += (last ? Math.min(now - last, 60) : 0) * 0.0006;
      spindle.quaternion.setFromAxisAngle(
        new THREE.Vector3(...axis(blank, cut).u),
        phase,
      );
      render();
    }
    last = now;
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  return {
    rebuild,
    mesh,
    setGhost(v) {
      showGhost = v;
      if (stock) stock.visible = v;
      render();
    },
    setAxes(v) {
      showAxes = v;
      markerRoot.children.forEach((o) => {
        if (o.userData.other) o.visible = v;
      });
      render();
    },
    setSpin(v) {
      spin = v;
      if (!v) {
        phase = 0;
        spindle.quaternion.identity();
        render();
      }
    },
    front() {
      yaw = 0;
      pitch = 0;
      zoom = 1;
      render();
    },
    iso() {
      yaw = 0.55;
      pitch = 0.3;
      zoom = 1;
      render();
    },
  };
}
