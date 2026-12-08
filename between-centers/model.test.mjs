import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultBlank,
  defaultCut,
  axis,
  compileField,
  buildMesh,
  stlBuffer,
  validate,
  cutRadius,
} from "./model.mjs";
const blank = { length: 200, size: 60, shape: "round", collar: 10 };
const cylinder = {
  ...defaultCut(),
  d0: 30,
  dm: 30,
  d1: 30,
  start: 0,
  end: 100,
};
test("equal offsets are parallel; opposite offsets have expected tilt", () => {
  const c = { ...cylinder, ax: 12, bx: 12 };
  assert.equal(axis(blank, c).tilt, 0);
  assert.ok(
    Math.abs(
      axis(blank, { ...c, ax: -12 }).tilt -
        (Math.atan2(24, 200) * 180) / Math.PI,
    ) < 1e-10,
  );
});
test("centered cut keeps its cylinder and protects end collars", () => {
  const f = compileField(blank, [cylinder]);
  assert.ok(f(14, 0, 100) < 0);
  assert.ok(f(16, 0, 100) > 0);
  assert.ok(f(25, 0, 5) < 0);
  assert.ok(f(31, 0, 5) > 0);
});
test("offset cut actually removes the opposite side of the blank", () => {
  const f = compileField(blank, [{ ...cylinder, ax: 12, bx: 12 }]);
  assert.ok(f(20, 0, 100) < 0);
  assert.ok(f(-10, 0, 100) > 0);
  assert.ok(f(31, 0, 100) > 0);
});
test("tilted cut uses perpendicular axis distance, not interpolated XY circle", () => {
  const c = { ...cylinder, ax: -20, bx: 20, d0: 20, dm: 20, d1: 20 },
    f = compileField(blank, [c]);
  assert.ok(f(10.1, 0, 100) < 0);
  assert.ok(f(10.3, 0, 100) > 0);
  assert.ok(f(0, 10.1, 100) > 0);
});
test("profiles interpolate specified diameters at start middle end", () => {
  const c = defaultCut();
  assert.equal(cutRadius(c, c.start / 100), c.d0 / 2);
  assert.equal(cutRadius(c, (c.start + c.end) / 200), c.dm / 2);
  assert.equal(cutRadius(c, c.end / 100), c.d1 / 2);
});
test("successive cuts only subtract; order and duplicate cuts do not change field", () => {
  const a = { ...cylinder, ax: -10, bx: 10 },
    b = { ...cylinder, ay: 10, by: -10 },
    one = compileField(blank, [a]),
    two = compileField(blank, [a, b]),
    reverse = compileField(blank, [b, a]),
    repeat = compileField(blank, [a, a]);
  for (let x = -25; x <= 25; x += 5)
    for (let y = -25; y <= 25; y += 5)
      for (let z = 20; z < 190; z += 15) {
        assert.ok(two(x, y, z) >= one(x, y, z));
        assert.equal(two(x, y, z), reverse(x, y, z));
        assert.equal(one(x, y, z), repeat(x, y, z));
      }
});
test("sampled cylinder with collars matches analytic volume within 5%", () => {
  const m = buildMesh(blank, [cylinder], 24);
  const target = Math.PI * (15 ** 2 * 180 + 30 ** 2 * 20);
  assert.ok(
    Math.abs(m.volume - target) / target < 0.05,
    `${m.volume} vs ${target}`,
  );
  assert.equal(m.emptySection, false);
  assert.ok(m.positions.every(Number.isFinite));
  const stl = stlBuffer(m.positions);
  assert.equal(stl.byteLength, 84 + (m.positions.length / 9) * 50);
  assert.equal(new DataView(stl).getUint32(80, true), m.positions.length / 9);
});
test("disjoint cuts report a completely empty cross-section", () => {
  const a = { ...cylinder, ax: -20, bx: -20, d0: 10, dm: 10, d1: 10 },
    b = { ...a, ax: 20, bx: 20 };
  assert.equal(buildMesh(blank, [a, b], 18).emptySection, true);
});
test("invalid imports and unsafe numeric values are rejected", () => {
  assert.throws(() => validate(blank, [{ ...cylinder, ax: Infinity }]));
  assert.throws(() => validate(blank, [{ ...cylinder, ax: 28 }]));
  assert.throws(() => validate(blank, [{ ...cylinder, start: 95, end: 95 }]));
  assert.throws(() => validate({ ...blank, length: 0 }, []));
});
