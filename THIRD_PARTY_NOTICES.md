# Third-Party Notices

This repository (`oc-to-live2d`) contains original Agent Skill instructions, orchestration scripts, workflow templates, and demo page code licensed under **[MITNC-1.0](./LICENSE)** (`Copyright (c) 2026 Rainfall66`).

Certain files redistributed inside `docs/` for the GitHub Pages interactive demo are derived from or built by third-party open-source projects and **remain governed by their original licenses** as listed below. Nothing in [`LICENSE`](./LICENSE) alters, restricts, or replaces the original license terms of those upstream components.

---

## 1. Bundled Third-Party Components (`docs/`)

### PSD2Live Web Player & Runtime (`docs/p2l.js`, `docs/p2l_runtime.wasm`)

- **Upstream Repository**: <https://github.com/tsunehimatoi/psd2live> (`targets/web/` and `runtime/` modules)
- **Original License**: **MIT License** (independently licensed from the GPL-3.0 desktop editor)
- **Modifications**:
  - `docs/p2l_runtime.wasm`: redistributed unmodified from PSD2Live's MIT-licensed Rust WebAssembly runtime (`runtime/`).
  - `docs/p2l.js`: derived from PSD2Live's MIT-licensed web player (`targets/web/.../p2l.js`), with an optional `meshDeform` callback hook added by `Rainfall66` for real-time vertex-level hair/skirt breeze deformation. Original upstream code remains under the MIT License below.

```text
MIT License

Copyright (c) 2026 PSD2Live contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

#### Decompression Crates Statically Compiled into `p2l_runtime.wasm`

Per PSD2Live's upstream `THIRD_PARTY_NOTICES.md`, the `p2l_runtime.wasm` binary reads compressed `.p2lrt` chunks using the following permissively licensed Rust crates:

- **[miniz_oxide](https://github.com/Frommi/miniz_oxide)** — MIT / Zlib / Apache-2.0
- **adler2** — 0BSD / MIT / Apache-2.0
- **[ruzstd](https://github.com/KillingSpark/zstd-rs)** — MIT
- **twox-hash** — MIT

---

## 2. External Upstream Projects Orchestrated (Not Bundled)

The following projects are **not bundled** in this repository. Users install and run them separately under their respective licenses:

| Project / Weights | Upstream URL | License | How Used |
|---|---|---|---|
| **See-through** | <https://github.com/shitagaki-lab/see-through> | Apache-2.0 (model weights inherit **CreativeML Open RAIL++-M** use-based restrictions) | Optional local layer decomposition pipeline |
| **See-through NF4 Weights** (`24yearsold`) | <https://huggingface.co/24yearsold/seethroughv0.0.2_layerdiff3d_nf4> & <https://huggingface.co/24yearsold/seethroughv0.0.1_marigold_nf4> | Apache-2.0 + CreativeML Open RAIL++-M | Referenced by repo ID in `workflows/seethrough_nf4_12g.json` |
| **ComfyUI-See-through** | <https://github.com/jtydhr88/ComfyUI-See-through> | MIT (declared in `pyproject.toml`) | Referenced by ComfyUI node names in `workflows/*.json` |
| **BiRefNet** | <https://github.com/ZhengPeng7/BiRefNet> | MIT | Recommended local foreground/background matting tool for 16:9 wallpapers |
| **live2d-from-image** | <https://github.com/shino369/live2d-from-image> | MIT (bundled sample artwork may have separate terms) | Invoked externally via CLI in `scripts/build_oc.mjs` |
| **PSD2Live** (Desktop / Headless CLI & MCP) | <https://github.com/tsunehimatoi/psd2live> | GPL-3.0 (main app & Cubism/PSD exporters); MIT (`runtime/` & `targets/web/`) | Invoked externally as a separate process |
| **AITuber OnAir** | <https://github.com/shinshin86/aituber-onair> | MIT | Optional downstream target documented in `references/export_targets.md` |
| **LangCore Live2D Studio** | <https://github.com/Misakago/langcore-live2d-studio> | AGPL-3.0 | Optional downstream reference only (zero code included) |

---

## 3. Third-Party Trademarks & Format Notice

- This project is an independent open-source skill and workflow collection with **no affiliation, sponsorship, or endorsement** from **Live2D Inc.**, **DenchiSoft (VTube Studio)**, **Wallpaper Engine**, or any other trademark holder mentioned in the documentation.
- Neither this repository nor its GitHub Pages demo includes or distributes any **Live2D Cubism SDK** binaries, headers, or proprietary components.
- `Live2D`, `Cubism`, `.moc3`, `.cmo3`, `VTube Studio`, and `Wallpaper Engine` are trademarks or format names of their respective owners and are referenced solely to describe format interoperability.
- If you export or commercially distribute `.moc3` models or use third-party runtime SDKs / model weights (such as See-through weights under CreativeML Open RAIL++-M), you are solely responsible for complying with the applicable license agreements and EULAs.
