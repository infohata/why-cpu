"use strict";
(function () {
  const $ = (id) => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";

  // Warp illustration: 32 lanes, condition true for half.
  for (const [id, first] of [["lanes-a", true], ["lanes-b", false]]) {
    const box = $(id);
    if (!box) continue;
    for (let i = 0; i < 32; i++) {
      const lane = document.createElement("span");
      const active = first ? i < 16 : i >= 16;
      lane.className = "lane" + (active ? (first ? " on-a" : " on-b") : "");
      box.appendChild(lane);
    }
  }

  // Open a section when a link or a citation points into it.
  function openTarget() {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    const d = el.closest("details");
    if (d && !d.open) d.open = true;
    el.scrollIntoView();
  }
  window.addEventListener("hashchange", openTarget);
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const el = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
    const d = el && el.closest("details");
    if (d && !d.open) d.open = true;
  });

  const sections = Array.from(document.querySelectorAll("details.deep"));
  const toggle = $("toggle-all");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const openAll = sections.some((d) => !d.open);
      sections.forEach((d) => { d.open = openAll; });
      toggle.textContent = openAll ? "Close all sections" : "Open all sections";
    });
  }

  // Amdahl model. All inputs are illustrative parameters.
  const serial = $("serial"), pspeed = $("pspeed"), slow = $("slow");
  if (!serial || !pspeed || !slow) { openTarget(); return; }
  const defaults = { serial: 5, pspeed: 50, slow: 5 };

  function times(s, P, k) {
    return {
      cpu: 1,
      gpu: s * k + (1 - s) / P,
      both: s + (1 - s) / P,
    };
  }

  const fmtX = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + "x";

  function el(name, attrs, text) {
    const n = document.createElementNS(NS, name);
    for (const key in attrs) n.setAttribute(key, attrs[key]);
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function niceStep(max) {
    const raw = max / 5;
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    for (const m of [1, 2, 2.5, 5, 10]) if (m * pow >= raw) return m * pow;
    return 10 * pow;
  }

  function chartLayout(svg) {
    // Narrow screens shrink a 640-wide viewBox, so axis labels become tiny.
    // Use a narrower viewBox and larger type so labels stay readable near 390px.
    const cssW = svg.getBoundingClientRect().width;
    const narrow = cssW > 0 ? cssW < 480 : window.innerWidth <= 620;
    if (narrow) {
      svg.setAttribute("viewBox", "0 0 320 300");
      return {
        W: 320, H: 300, L: 58, R: 10, T: 72, B: 54,
        tick: 16, axis: 16, legend: 15, yTitleX: 14,
        legendStep: 8.2, legendGap: 10,
      };
    }
    svg.setAttribute("viewBox", "0 0 640 360");
    return {
      W: 640, H: 360, L: 58, R: 18, T: 34, B: 52,
      tick: 14, axis: 15, legend: 15, yTitleX: 14,
      legendStep: 7.4, legendGap: 18,
    };
  }

  function draw(s, P, k) {
    const svg = $("chart");
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const lay = chartLayout(svg);
    const W = lay.W, H = lay.H, L = lay.L, R = lay.R, T = lay.T, B = lay.B;
    const pw = W - L - R, ph = H - T - B;
    const N = 200;
    const series = [
      { key: "cpu", color: "#73d6be", label: "CPU-only", dash: "6 5" },
      { key: "gpu", color: "#f0a36f", label: "GPU-only" },
      { key: "both", color: "#5d9fe8", label: "CPU + GPU" },
    ];
    const pts = { cpu: [], gpu: [], both: [] };
    let ymax = 1;
    for (let i = 0; i <= N; i++) {
      const x = i / N;
      const t = times(x, P, k);
      for (const key in pts) {
        const v = 1 / t[key];
        pts[key].push([x, v]);
        if (v > ymax) ymax = v;
      }
    }
    const step = niceStep(ymax);
    const top = Math.ceil(ymax / step) * step;
    const X = (x) => L + x * pw;
    const Y = (v) => T + ph - (v / top) * ph;

    for (let v = 0; v <= top + 1e-9; v += step) {
      svg.appendChild(el("line", { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: "#2b3b43" }));
      svg.appendChild(el("text", { x: L - 8, y: Y(v) + 5, "text-anchor": "end", "font-size": lay.tick }, String(+v.toFixed(2)) + "x"));
    }
    for (let p = 0; p <= 100; p += 20) {
      svg.appendChild(el("text", { x: X(p / 100), y: T + ph + 22, "text-anchor": "middle", "font-size": lay.tick }, p + "%"));
    }
    svg.appendChild(el("text", { x: L + pw / 2, y: H - 12, "text-anchor": "middle", "font-size": lay.axis }, "Serial fraction of the workload"));
    const yl = el("text", { x: lay.yTitleX, y: T + ph / 2, "text-anchor": "middle", "font-size": lay.axis, transform: "rotate(-90 " + lay.yTitleX + " " + (T + ph / 2) + ")" }, "Speedup vs CPU-only");
    svg.appendChild(yl);

    // marker at current serial fraction
    svg.appendChild(el("line", { x1: X(s), x2: X(s), y1: T, y2: T + ph, stroke: "#edf1ee", "stroke-opacity": 0.55, "stroke-dasharray": "3 4" }));

    for (const sr of series) {
      const d = pts[sr.key].map(([x, v], i) => (i ? "L" : "M") + X(x).toFixed(1) + " " + Y(v).toFixed(1)).join(" ");
      const attrs = { d, fill: "none", stroke: sr.color, "stroke-width": 2.5, "stroke-linejoin": "round" };
      if (sr.dash) attrs["stroke-dasharray"] = sr.dash;
      svg.appendChild(el("path", attrs));
    }
    const t = times(s, P, k);
    for (const sr of series) {
      svg.appendChild(el("circle", { cx: X(s), cy: Y(1 / t[sr.key]), r: 5, fill: sr.color, stroke: "#152026", "stroke-width": 2 }));
    }

    // legend
    let lx = L;
    let ly = 16;
    for (const sr of series) {
      const itemW = 34 + sr.label.length * lay.legendStep + lay.legendGap;
      if (lx > L && lx + itemW > W - R) {
        lx = L;
        ly += 20;
      }
      const line = el("line", { x1: lx, x2: lx + 22, y1: ly, y2: ly, stroke: sr.color, "stroke-width": 3 });
      if (sr.dash) line.setAttribute("stroke-dasharray", sr.dash);
      svg.appendChild(line);
      svg.appendChild(el("text", { x: lx + 28, y: ly + 6, "font-size": lay.legend, fill: "#edf1ee" }, sr.label));
      lx += itemW;
    }
  }

  function update() {
    const s = Number(serial.value) / 100;
    const P = Number(pspeed.value);
    const k = Number(slow.value);
    $("serial-out").textContent = (+(s * 100).toFixed(1)) + "%";
    $("pspeed-out").textContent = P + "x";
    $("slow-out").textContent = (+k.toFixed(1)) + "x";
    const t = times(s, P, k);
    $("r-cpu").textContent = fmtX(1 / t.cpu);
    $("r-gpu").textContent = fmtX(1 / t.gpu);
    $("r-both").textContent = fmtX(1 / t.both);
    draw(s, P, k);
    $("chart-desc").textContent = "At a serial fraction of " + (+(s * 100).toFixed(1)) + "%, speedup is CPU-only " + fmtX(1) + ", GPU-only " + fmtX(1 / t.gpu) + ", CPU + GPU " + fmtX(1 / t.both) + ".";
  }

  for (const input of [serial, pspeed, slow]) input.addEventListener("input", update);
  $("reset").addEventListener("click", () => {
    serial.value = defaults.serial;
    pspeed.value = defaults.pspeed;
    slow.value = defaults.slow;
    update();
  });
  update();
  openTarget();

  const amdahl = $("amdahl");
  if (amdahl) {
    amdahl.addEventListener("toggle", () => {
      if (amdahl.open) update();
    });
  }
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(update, 80);
  });
})();
