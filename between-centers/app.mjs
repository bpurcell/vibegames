import {
  defaultBlank,
  defaultCut,
  axis,
  clamp,
  compileField,
  cutRadius,
  validate,
  stlBuffer,
} from "./model.mjs";
const $ = (id) => document.getElementById(id);
let blank = defaultBlank(),
  cuts = [{ ...defaultCut(), enabled: true }],
  selected = 0,
  view = null,
  mesh = null,
  generation = 0,
  busy = false,
  pending = null,
  timer = null;
const worker = new Worker(new URL("./worker.mjs", import.meta.url), {
  type: "module",
});
const active = () => cuts[selected],
  enabled = () => cuts.filter((c) => c.enabled),
  fmt = (n) => `${n.toFixed(1)} mm`;
import("./view.mjs")
  .then(({ createView }) => {
    try {
      view = createView($("viewport"));
      view.rebuild(blank, cuts, selected);
      if (mesh) view.mesh(mesh.positions);
    } catch (e) {
      showRenderError(e);
    }
  })
  .catch(showRenderError);
function showRenderError(e) {
  $("renderError").hidden = false;
  $("renderError").textContent =
    "3D preview could not start. Use a browser with WebGL enabled. The end diagrams, cross-section, and geometry exports remain available.";
  console.error(e);
}
function canvas(id) {
  const el = $(id),
    c = el.getContext("2d");
  c.clearRect(0, 0, el.width, el.height);
  return c;
}
function circle(c, x, y, r, color, fill = true) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    c.fillStyle = color;
    c.fill();
  } else {
    c.strokeStyle = color;
    c.stroke();
  }
}
function drawPad(id, end) {
  const el = $(id),
    c = canvas(id),
    cx = el.width / 2,
    cy = el.height / 2,
    s = 160 / blank.size;
  c.lineWidth = 1;
  c.strokeStyle = "#7d9681";
  if (blank.shape === "round")
    circle(c, cx, cy, (blank.size * s) / 2, "#7d9681", false);
  else c.strokeRect(cx - 80, cy - 80, 160, 160);
  c.setLineDash([3, 4]);
  c.beginPath();
  c.moveTo(cx - 95, cy);
  c.lineTo(cx + 95, cy);
  c.moveTo(cx, cy - 95);
  c.lineTo(cx, cy + 95);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = "#b6c7b5";
  c.font = "12px system-ui";
  c.fillText("+X", cx + 84, cy - 5);
  c.fillText("+Y", cx + 4, cy - 85);
  circle(c, cx, cy, 3, "#8cbd9d");
  cuts.forEach((cut, i) => {
    if (!cut.enabled && i !== selected) return;
    const x = cut[end + "x"],
      y = cut[end + "y"];
    circle(
      c,
      cx + x * s,
      cy - y * s,
      i === selected ? 7 : 4,
      i === selected ? "#ffa65f" : "#a6b9bc",
    );
    c.fillStyle = "#f0dcc0";
    c.fillText(String(i + 1), cx + x * s + 9, cy - y * s - 7);
  });
}
function drawProfile() {
  const c = canvas("profile"),
    cut = active();
  c.strokeStyle = "#8d9b8c";
  c.beginPath();
  c.moveTo(10, 85);
  c.lineTo(230, 85);
  c.stroke();
  c.beginPath();
  for (let i = 0; i <= 100; i++) {
    const t = cut.start / 100 + (((cut.end - cut.start) / 100) * i) / 100,
      r = cutRadius(cut, t);
    const x = 10 + i * 2.2,
      y = 85 - (r / (blank.size * 0.9)) * 65;
    i ? c.lineTo(x, y) : c.moveTo(x, y);
  }
  c.strokeStyle = "#edb176";
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = "#aebcad";
  c.font = "12px system-ui";
  c.fillText("Start", 10, 99);
  c.fillText("Middle", 100, 99);
  c.fillText("End", 205, 99);
}
function drawSlice() {
  let field;
  try {
    field = compileField(blank, enabled());
  } catch {
    return;
  }
  const c = canvas("slice"),
    w = 400,
    h = 300,
    scale = 240 / blank.size,
    z = (blank.length * Number($("section").value)) / 100;
  $("sectionOut").textContent = fmt(z);
  const img = c.createImageData(w, h);
  for (let py = 20; py < 280; py += 2)
    for (let px = 70; px < 330; px += 2) {
      const x = (px - w / 2) / scale,
        y = (h / 2 - py) / scale;
      const raw =
        blank.shape === "round"
          ? Math.hypot(x, y) <= blank.size / 2
          : Math.max(Math.abs(x), Math.abs(y)) <= blank.size / 2;
      const retained = field(x, y, z) <= 0;
      const rgb = retained ? [194, 140, 79] : raw ? [61, 79, 66] : [32, 48, 43];
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          const at = ((py + j) * w + px + i) * 4;
          img.data.set([...rgb, 255], at);
        }
    }
  c.putImageData(img, 0, 0);
  const t = z / blank.length,
    cut = active();
  circle(
    c,
    w / 2 + (cut.ax + (cut.bx - cut.ax) * t) * scale,
    h / 2 - (cut.ay + (cut.by - cut.ay) * t) * scale,
    4,
    "#ffb06b",
  );
  circle(c, w / 2, h / 2, 2, "#a9dec0");
}
function constrain(x, y) {
  const r = blank.size / 2 - 3;
  if (blank.shape === "round") {
    const len = Math.hypot(x, y);
    return len > r ? [(x * r) / len, (y * r) / len] : [x, y];
  }
  return [clamp(x, -r, r), clamp(y, -r, r)];
}
function history() {
  const host = $("history");
  host.replaceChildren();
  cuts.forEach((cut, i) => {
    const row = document.createElement("div");
    row.className = "history-row";
    const check = document.createElement("input");
    check.type = "checkbox";
    check.checked = cut.enabled;
    check.setAttribute("aria-label", `Enable cut ${i + 1}`);
    check.addEventListener("change", () => {
      cut.enabled = check.checked;
      change();
    });
    const button = document.createElement("button");
    button.textContent = `Cut ${i + 1}`;
    button.className = "select-cut" + (i === selected ? " selected" : "");
    button.addEventListener("click", () => {
      selected = i;
      sync();
      change(false);
    });
    const del = document.createElement("button");
    del.textContent = "×";
    del.className = "delete-cut";
    del.setAttribute("aria-label", `Delete cut ${i + 1}`);
    del.disabled = cuts.length === 1;
    del.addEventListener("click", () => {
      cuts.splice(i, 1);
      selected = Math.min(selected, cuts.length - 1);
      sync();
      change();
    });
    row.append(check, button, del);
    host.append(row);
  });
  $("cutCount").textContent = `${cuts.length} / 6`;
  $("add").disabled = cuts.length >= 6;
}
function sync() {
  const cut = active();
  for (const id of ["length", "size", "collar"]) {
    $(id).value = blank[id];
    $(id + "Out").textContent = fmt(blank[id]);
  }
  $("stock").value = blank.shape;
  for (const id of ["ax", "ay", "bx", "by"]) {
    $(id).value = Number(cut[id].toFixed(2));
    $(id).min = -blank.size / 2 + 3;
    $(id).max = blank.size / 2 - 3;
  }
  for (const id of ["d0", "dm", "d1", "start", "end"]) {
    $(id).value = cut[id];
    $(id + "Out").textContent = ["start", "end"].includes(id)
      ? `${cut[id].toFixed(0)}%`
      : fmt(cut[id]);
  }
  $("selectedTitle").textContent = `Cut ${selected + 1} · mounting points`;
  history();
}
function change(rebuild = true) {
  const a = axis(blank, active());
  $("tilt").textContent = `${a.tilt.toFixed(2)}°`;
  $("separation").textContent = fmt(a.length);
  drawPad("drivePad", "a");
  drawPad("tailPad", "b");
  drawProfile();
  drawSlice();
  view?.rebuild(blank, cuts, selected);
  if (rebuild) {
    mesh = null;
    $("stl").disabled = true;
    $("remaining").textContent = "…";
    $("warning").textContent = "";
    const id = ++generation;
    pending = {
      id,
      blank: structuredClone(blank),
      cuts: structuredClone(enabled()),
      resolution: Number($("detail").value),
    };
    $("computing").hidden = false;
    $("computing").textContent = "Updating geometry…";
    clearTimeout(timer);
    timer = setTimeout(dispatch, 100);
  }
}
function dispatch() {
  if (busy || !pending) return;
  busy = true;
  const job = pending;
  pending = null;
  worker.postMessage(job);
}
worker.onmessage = ({ data }) => {
  busy = false;
  if (data.id === generation) {
    if (data.error) {
      $("warning").textContent = data.error;
      $("computing").textContent = "Check the cut settings.";
    } else {
      mesh = data;
      view?.mesh(data.positions);
      $("computing").hidden = true;
      $("stl").disabled = !data.positions.length;
      const stockVolume =
          blank.length *
          blank.size ** 2 *
          (blank.shape === "round" ? Math.PI / 4 : 1),
        percent = (100 * data.volume) / stockVolume;
      $("remaining").textContent = `${clamp(percent, 0, 100).toFixed(1)}%`;
      const ignored = !active().enabled
        ? " Selected cut is disabled and does not remove wood."
        : "";
      $("warning").textContent =
        (data.emptySection
          ? "No wood was detected at a sampled cross-section. The blank may be disconnected; thin features can be smaller than the mesh resolution."
          : percent < 12
            ? "Very little material remains. This is not a mounting-strength assessment."
            : `Approximate surface resolution: ${data.spacing.toFixed(1)} mm. Check the cross-section for thin areas; the model does not certify a safe setup.`) +
        ignored;
    }
  }
  dispatch();
};
worker.onerror = () => {
  busy = false;
  pending = null;
  $("warning").textContent =
    "The geometry worker failed. Reload the page to restart; your current parameters can still be saved.";
  $("computing").textContent = "Geometry unavailable";
  $("stl").disabled = true;
};
for (const id of ["length", "size", "collar"])
  $(id).addEventListener("input", () => {
    blank[id] = Number($(id).value);
    if (id === "size")
      for (const c of cuts) {
        [c.ax, c.ay] = constrain(c.ax, c.ay);
        [c.bx, c.by] = constrain(c.bx, c.by);
      }
    sync();
    change();
  });
$("stock").addEventListener("change", () => {
  blank.shape = $("stock").value;
  for (const c of cuts) {
    [c.ax, c.ay] = constrain(c.ax, c.ay);
    [c.bx, c.by] = constrain(c.bx, c.by);
  }
  sync();
  change();
});
for (const id of ["ax", "ay", "bx", "by"])
  $(id).addEventListener("input", () => {
    const value = Number($(id).value);
    if (!Number.isFinite(value) || $(id).value === "") return;
    const c = active();
    c[id] = value;
    const end = id[0];
    [c[end + "x"], c[end + "y"]] = constrain(c[end + "x"], c[end + "y"]);
    for (const k of ["ax", "ay", "bx", "by"])
      $(k).value = Number(c[k].toFixed(2));
    change();
  });
for (const id of ["d0", "dm", "d1", "start", "end"])
  $(id).addEventListener("input", () => {
    const c = active();
    c[id] = Number($(id).value);
    if (id === "start" && c.start > c.end - 5) c.end = c.start + 5;
    if (id === "end" && c.end < c.start + 5) c.start = c.end - 5;
    sync();
    change();
  });
function padEvents(id, end) {
  const el = $(id);
  let dragging = false;
  function move(e) {
    const rect = el.getBoundingClientRect(),
      x =
        (((e.clientX - rect.left) / rect.width) * 240 - 120) /
        (160 / blank.size),
      y =
        (105 - ((e.clientY - rect.top) / rect.height) * 210) /
        (160 / blank.size);
    [active()[end + "x"], active()[end + "y"]] = constrain(x, y);
    sync();
    change();
  }
  el.addEventListener("pointerdown", (e) => {
    dragging = true;
    el.setPointerCapture(e.pointerId);
    move(e);
  });
  el.addEventListener("pointermove", (e) => {
    if (dragging) move(e);
  });
  for (const evt of ["pointerup", "pointercancel"])
    el.addEventListener(evt, () => (dragging = false));
}
padEvents("drivePad", "a");
padEvents("tailPad", "b");
$("section").addEventListener("input", drawSlice);
$("detail").addEventListener("change", () => change());
$("ghost").addEventListener("change", () => view?.setGhost($("ghost").checked));
$("axes").addEventListener("change", () => view?.setAxes($("axes").checked));
$("front").addEventListener("click", () => view?.front());
$("iso").addEventListener("click", () => view?.iso());
$("spin").addEventListener("click", () => {
  const on = $("spin").getAttribute("aria-pressed") !== "true";
  $("spin").setAttribute("aria-pressed", on);
  $("spin").textContent = on ? "Stop spinning" : "Spin on selected axis";
  view?.setSpin(on);
});
$("add").addEventListener("click", () => {
  if (cuts.length >= 6) return;
  cuts.push({ ...active(), enabled: true });
  selected = cuts.length - 1;
  sync();
  change();
});
function preset(name) {
  blank = defaultBlank();
  cuts = [{ ...defaultCut(), enabled: true }];
  selected = 0;
  if (name === "parallel") Object.assign(cuts[0], { ax: 12, bx: 12 });
  if (name === "tilted") Object.assign(cuts[0], { ax: -16, bx: 16 });
  if (name === "twist") {
    cuts = [
      {
        ...defaultCut(),
        ax: -12,
        ay: 0,
        bx: 12,
        by: 0,
        d0: 64,
        dm: 50,
        d1: 64,
        enabled: true,
      },
      {
        ...defaultCut(),
        ax: 0,
        ay: 12,
        bx: 0,
        by: -12,
        d0: 64,
        dm: 50,
        d1: 64,
        enabled: true,
      },
    ];
    selected = 1;
  }
  sync();
  change();
}
$("reset").addEventListener("click", () => preset("centered"));
document
  .querySelectorAll("[data-preset]")
  .forEach((b) => b.addEventListener("click", () => preset(b.dataset.preset)));
document.querySelectorAll("[data-profile]").forEach((b) =>
  b.addEventListener("click", () => {
    const c = active(),
      d = blank.size * 0.75;
    Object.assign(
      c,
      b.dataset.profile === "straight"
        ? { d0: d, dm: d, d1: d }
        : b.dataset.profile === "bead"
          ? { d0: d * 0.6, dm: d, d1: d * 0.6 }
          : b.dataset.profile === "taper"
            ? { d0: d, dm: d * 0.75, d1: d * 0.5 }
            : { d0: d, dm: d * 0.6, d1: d },
    );
    sync();
    change();
  }),
);
function download(blob, name) {
  const u = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
$("save").addEventListener("click", () =>
  download(
    new Blob([JSON.stringify({ version: 1, blank, cuts }, null, 2)], {
      type: "application/json",
    }),
    "between-centers-study.json",
  ),
);
$("load").addEventListener("change", async () => {
  try {
    const f = $("load").files[0];
    if (!f) return;
    if (f.size > 100000) throw Error("Choose a study JSON file under 100 KB.");
    const d = JSON.parse(await f.text());
    if (d.version !== 1 || !d.cuts?.length)
      throw Error("This is not a version 1 Between Centers study.");
    validate(d.blank, d.cuts);
    blank = {
      length: d.blank.length,
      size: d.blank.size,
      shape: d.blank.shape,
      collar: d.blank.collar,
    };
    cuts = d.cuts.map((c) =>
      Object.fromEntries([
        ...["ax", "ay", "bx", "by", "d0", "dm", "d1", "start", "end"].map(
          (k) => [k, c[k]],
        ),
        ["enabled", c.enabled !== false],
      ]),
    );
    selected = 0;
    sync();
    change();
  } catch (e) {
    $("warning").textContent = e.message;
  } finally {
    $("load").value = "";
  }
});
$("stl").addEventListener("click", () => {
  if (mesh)
    download(
      new Blob([stlBuffer(mesh.positions)], { type: "model/stl" }),
      "between-centers-shape-mm.stl",
    );
});
$("layout").addEventListener("click", () => {
  const w = blank.size * 2 + 50,
    h = blank.size + 65,
    cy = blank.size / 2 + 30;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><g font-family="sans-serif" font-size="3" fill="#222"><text x="10" y="8">BETWEEN CENTERS · ${blank.length} mm long · print actual size</text><text x="10" y="14">Shared X/Y datum. Tail diagram is NOT a mirrored outside view.</text>`;
  for (const [e, cx, label] of [
    ["a", blank.size / 2 + 10, "Drive"],
    ["b", blank.size * 1.5 + 35, "Tail"],
  ]) {
    s +=
      `<text x="${cx - 8}" y="23">${label}</text><g fill="none" stroke="#222" stroke-width=".25">` +
      (blank.shape === "round"
        ? `<circle cx="${cx}" cy="${cy}" r="${blank.size / 2}"/>`
        : `<rect x="${cx - blank.size / 2}" y="${cy - blank.size / 2}" width="${blank.size}" height="${blank.size}"/>`) +
      `<path stroke-dasharray="1 1" d="M${cx - blank.size / 2} ${cy}h${blank.size}M${cx} ${cy - blank.size / 2}v${blank.size}"/></g><text x="${cx + blank.size / 2 - 7}" y="${cy - 2}">+X</text>`;
    cuts.forEach((c, i) => {
      s += `<circle cx="${cx + c[e + "x"]}" cy="${cy - c[e + "y"]}" r=".8" fill="none" stroke="#222" stroke-width=".25"/><text x="${cx + c[e + "x"] + 2}" y="${cy - c[e + "y"] - 2}">${i + 1}${c.enabled ? "" : " (off)"}</text>`;
    });
  }
  s += `<path d="M10 ${h - 15}h50m-50 -2v4m50 -4v4" fill="none" stroke="#222" stroke-width=".3"/><text x="10" y="${h - 7}">50 mm calibration. Check setup and support independently.</text></g></svg>`;
  download(
    new Blob([s], { type: "image/svg+xml" }),
    "between-centers-end-layout.svg",
  );
});
sync();
change();
