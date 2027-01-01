# why-cpu

Why the CPU still matters next to the GPU: an interactive explainer.

# Why is there a CPU next to the GPU?

A static explainer on why computers pair CPUs with GPUs. It starts with a short answer, then goes deeper into latency versus throughput, warp divergence, the operating system's interrupts, page tables and privilege modes, who launches GPU kernels, Amdahl's law (with an interactive model), and NVIDIA's Grace Hopper and Vera Rubin CPU + GPU designs.

Live page: https://infohata.github.io/why-cpu/

## Files

- `index.html`: the page content and sources.
- `style.css`: styling, dark theme, mobile layout.
- `app.js`: opens sections from links, the warp illustration, and the Amdahl's law model with its SVG chart.
- `screenshots/`: desktop and mobile screenshots from the verification run. Not needed to serve the page.

No build step, no dependencies, no CDN. Open `index.html` in a browser, or serve the folder with any static server.

## The interactive model

The model compares three ways to run one workload, relative to running it on the CPU alone:

- CPU-only: time = 1.
- CPU + GPU: the serial fraction `s` runs on the CPU, the parallel part runs on the GPU with speedup `P`. Time = `s + (1 - s) / P`.
- GPU-only: the parallel part runs on the GPU with speedup `P`, and the serial part runs on one GPU thread that is `k` times slower than the CPU. Time = `s * k + (1 - s) / P`.

Speedup is 1 divided by the time. `s`, `P` and `k` are illustrative model parameters chosen with the sliders, not measurements. The model ignores data transfer and kernel launch overhead.

## Sources

Every factual claim on the page links to a numbered source at the bottom, mostly NVIDIA documentation and product pages, Linux kernel documentation, and the Amdahl (1967) and Hill and Marty (2008) papers. Sources last checked 1 January 2027.

## Publish

Push these files to the root of the `main` branch of `infohata/why-cpu` and serve GitHub Pages from `main`, root.
