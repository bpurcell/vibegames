// Units: millimeters. Blank coordinates: drive z=0, tail z=length.
export const defaultBlank = () => ({
  length: 220,
  size: 65,
  shape: "round",
  collar: 10,
});
export const defaultCut = () => ({
  ax: 0,
  ay: 0,
  bx: 0,
  by: 0,
  d0: 48,
  dm: 34,
  d1: 48,
  start: 8,
  end: 92,
});
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function validate(blank, cuts) {
  if (!blank || !["round", "square"].includes(blank.shape))
    throw Error("Choose round or square stock.");
  for (const [k, a, b] of [
    ["length", 80, 400],
    ["size", 25, 100],
    ["collar", 5, 25],
  ])
    if (!Number.isFinite(blank[k]) || blank[k] < a || blank[k] > b)
      throw Error(`Blank ${k} must be ${a}–${b} mm.`);
  if (!Array.isArray(cuts) || cuts.length > 6)
    throw Error("Use at most six cuts.");
  for (const c of cuts) {
    for (const k of ["ax", "ay", "bx", "by", "d0", "dm", "d1", "start", "end"])
      if (!Number.isFinite(c?.[k]))
        throw Error("Every cut parameter must be a finite number.");
    for (const [x, y] of [
      [c.ax, c.ay],
      [c.bx, c.by],
    ]) {
      const limit = blank.size / 2 - 3;
      if (
        blank.shape === "round"
          ? Math.hypot(x, y) > limit + 1e-6
          : Math.max(Math.abs(x), Math.abs(y)) > limit + 1e-6
      )
        throw Error(
          "Keep each center at least 3 mm inside the original end face.",
        );
    }
    if (
      [c.d0, c.dm, c.d1].some((d) => d < 4 || d > 200) ||
      c.start < 0 ||
      c.end > 100 ||
      c.end - c.start < 5
    )
      throw Error(
        "Cut diameters must be 4–200 mm; the cut span must be at least 5%.",
      );
  }
}
export function axis(blank, c) {
  const dx = c.bx - c.ax,
    dy = c.by - c.ay,
    len = Math.hypot(dx, dy, blank.length);
  return {
    u: [dx / len, dy / len, blank.length / len],
    length: len,
    tilt: (Math.atan2(Math.hypot(dx, dy), blank.length) * 180) / Math.PI,
    offsetA: Math.hypot(c.ax, c.ay),
    offsetB: Math.hypot(c.bx, c.by),
  };
}
export function cutRadius(c, t) {
  const q = clamp((t - c.start / 100) / ((c.end - c.start) / 100), 0, 1);
  const half = q < 0.5 ? q * 2 : (q - 0.5) * 2;
  const blend = (1 - Math.cos(half * Math.PI)) / 2;
  return (
    (q < 0.5 ? c.d0 + (c.dm - c.d0) * blend : c.dm + (c.d1 - c.dm) * blend) / 2
  );
}
export function compileField(blank, cuts) {
  validate(blank, cuts);
  const prepared = cuts.map((c) => ({ c, ...axis(blank, c) })),
    r = blank.size / 2,
    L = blank.length;
  return (x, y, z) => {
    let f = Math.max(
      blank.shape === "round"
        ? Math.hypot(x, y) - r
        : Math.max(Math.abs(x), Math.abs(y)) - r,
      -z,
      z - L,
    );
    for (const { c, u, length } of prepared) {
      const dx = x - c.ax,
        dy = y - c.ay,
        s = dx * u[0] + dy * u[1] + z * u[2];
      const rho = Math.hypot(dx - s * u[0], dy - s * u[1], z - s * u[2]);
      // Retain everything inside the swept profile OR outside the cutting band.
      const keep = Math.min(
        rho - cutRadius(c, s / length),
        s - (c.start / 100) * length,
        (c.end / 100) * length - s,
        z - blank.collar,
        L - blank.collar - z,
      );
      f = Math.max(f, keep);
    }
    return f;
  };
}
const tets = [
  [0, 1, 3, 7],
  [0, 3, 2, 7],
  [0, 2, 6, 7],
  [0, 6, 4, 7],
  [0, 4, 5, 7],
  [0, 5, 1, 7],
];
const corners = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
];
export function buildMesh(blank, cuts, resolution = 42) {
  const field = compileField(blank, cuts),
    pad = blank.size * 0.035,
    n = resolution,
    nz = Math.ceil((blank.length / blank.size) * n),
    lo = -blank.size / 2 - pad,
    step = (blank.size + 2 * pad) / n,
    zlo = -pad,
    dz = (blank.length + 2 * pad) / nz;
  const stride = n + 1,
    plane = stride * stride,
    vals = new Float32Array(plane * (nz + 1));
  const index = (x, y, z) => z * plane + y * stride + x;
  let inside = 0;
  for (let z = 0; z <= nz; z++)
    for (let y = 0; y <= n; y++)
      for (let x = 0; x <= n; x++) {
        const v = field(lo + x * step, lo + y * step, zlo + z * dz);
        vals[index(x, y, z)] = v;
        if (v < 0) inside++;
      }
  const positions = [];
  function triangle(a, b, c, out) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    if (
      (uy * vz - uz * vy) * out[0] +
        (uz * vx - ux * vz) * out[1] +
        (ux * vy - uy * vx) * out[2] <
      0
    )
      [b, c] = [c, b];
    positions.push(...a, ...b, ...c);
  }
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = corners.map(([i, j, k]) => vals[index(x + i, y + j, z + k)]);
        if (v.every((q) => q >= 0) || v.every((q) => q < 0)) continue;
        const p = corners.map(([i, j, k]) => [
          lo + (x + i) * step,
          lo + (y + j) * step,
          zlo + (z + k) * dz,
        ]);
        for (const tet of tets) {
          const inn = tet.filter((i) => v[i] < 0),
            out = tet.filter((i) => v[i] >= 0);
          if (!inn.length || !out.length) continue;
          const vec = [0, 1, 2].map(
            (k) =>
              out.reduce((s, i) => s + p[i][k], 0) / out.length -
              inn.reduce((s, i) => s + p[i][k], 0) / inn.length,
          );
          const edge = (a, b) => {
            const t = v[a] / (v[a] - v[b]);
            return [0, 1, 2].map((k) => p[a][k] + t * (p[b][k] - p[a][k]));
          };
          if (inn.length === 1) {
            triangle(...out.map((j) => edge(inn[0], j)), vec);
          } else if (out.length === 1) {
            triangle(...inn.map((i) => edge(i, out[0])), vec);
          } else {
            const a = edge(inn[0], out[0]),
              b = edge(inn[0], out[1]),
              c = edge(inn[1], out[0]),
              d = edge(inn[1], out[1]);
            triangle(a, b, c, vec);
            triangle(b, d, c, vec);
          }
        }
      }
  let volume = 0;
  for (let i = 0; i < positions.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.slice(i, i + 9);
    volume +=
      (ax * (by * cz - bz * cy) +
        ay * (bz * cx - bx * cz) +
        az * (bx * cy - by * cx)) /
      6;
  }
  // An empty sampled section can indicate a disconnect; sub-grid features may be missed.
  let emptySection = false;
  for (let z = 1; z < nz; z++) {
    const zz = zlo + z * dz;
    if (zz <= blank.collar || zz >= blank.length - blank.collar) continue;
    let any = false;
    for (let y = 0; y <= n && !any; y++)
      for (let x = 0; x <= n; x++)
        if (vals[index(x, y, z)] < 0) {
          any = true;
          break;
        }
    if (!any) {
      emptySection = true;
      break;
    }
  }
  return {
    positions: new Float32Array(positions),
    volume: Math.abs(volume),
    emptySection,
    spacing: Math.max(step, dz),
  };
}
export function stlBuffer(positions) {
  const count = positions.length / 9,
    buffer = new ArrayBuffer(84 + count * 50),
    view = new DataView(buffer);
  view.setUint32(80, count, true);
  let at = 84;
  for (let i = 0; i < positions.length; i += 9) {
    const a = positions.subarray(i, i + 3),
      b = positions.subarray(i + 3, i + 6),
      c = positions.subarray(i + 6, i + 9),
      u = b.map((v, k) => v - a[k]),
      v = c.map((q, k) => q - a[k]),
      normal = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ],
      len = Math.hypot(...normal) || 1;
    for (const n of normal) {
      view.setFloat32(at, n / len, true);
      at += 4;
    }
    for (let j = 0; j < 9; j++) {
      view.setFloat32(at, positions[i + j], true);
      at += 4;
    }
    view.setUint16(at, 0, true);
    at += 2;
  }
  return buffer;
}
