<p align="center">
  <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
</p>

# OC to Live2D — Portable Agent Skill

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](./LICENSE)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-6366f1?logo=githubpages&logoColor=white)](https://rainfall66.github.io/oc-to-live2d/)
[![PSD Layer Explorer](https://img.shields.io/badge/19--Layer%20PSD-3D%20Exploded%20View-ec4899?logo=adobephotoshop&logoColor=white)](https://rainfall66.github.io/oc-to-live2d/layers.html)

A model-agnostic, cross-agent **Agent Skill** that turns a single character illustration (OC) or layered PSD into a **Live2D Cubism 5 model (`.moc3`)**, **VTube Studio package**, **interactive 2.5D live wallpaper**, or **AITuber avatar** — runnable 100% locally with zero Live2D Cubism Editor requirement.

Compatible with **Antigravity**, **Codex**, **Cursor**, **Copilot CLI**, and other non-Anthropic agents supporting the open Agent Skills (`SKILL.md`) format.

## Live Interactive Demo (GitHub Pages)

👉 **[Launch 1920×1080 Live2D Interactive Wallpaper Demo](https://rainfall66.github.io/oc-to-live2d/)**

[![Interactive Live2D Wallpaper Live Screenshot](./docs/assets/demo_live.jpg)](https://rainfall66.github.io/oc-to-live2d/)

Built end-to-end from **a single flat 1920×1080 RGB image** with zero manual Live2D Cubism Editor rigging:
- **Decoupled Eye Gaze & Head Follow**: Full-range eye tracking + eye-jelly bounce leading a graceful delayed head/body follow.
- **Traveling S-Wave Hair & Skirt Breeze**: Root-pinned multi-strand sea breeze across high-density hair/skirt meshes — swipe your pointer across the screen to brush her hair with wind.
- **2.5D Depth Parallax & Dual Particle FX**: Switch between Twilight Stardust and Sakura Petals, test expressions/motions, toggle head-turn range & breeze strength, or press `H` to hide the HUD.
- **Wallpaper Engine Ready**: The entire `docs/` bundle includes a valid `project.json` (`"type": "web"`).

### Interactive 19-Layer Character PSD Showcase (3D Exploded View)

👉 **[Open Interactive 19-Layer PSD Explorer](https://rainfall66.github.io/oc-to-live2d/layers.html)**

[![Interactive 19-Layer Character PSD 3D Exploded Explorer](./docs/assets/layers_exploded.jpg)](https://rainfall66.github.io/oc-to-live2d/layers.html)

Inspect the exact **19 transparent RGBA character parts** produced from a single flat illustration (`753×1023`, `98.0% IoU`, only `233 KB` WebP total):
- **3D Exploded Stack**: Drag to orbit in 3D, scrub the explosion depth (`0%` composite ↔ `100%` exploded), or play the **1→19 Auto-Assemble** animation.
- **Photoshop-Style Layer Panel**: Toggle eye visibility, **Solo (`S`)** any part, hover to X-ray isolate, or click one-tap presets (**Lift Bangs**, **Inspect Back Hair Inpaint**, **Face & Eyes Only**) to verify AI occluded-region inpainting.
- **3 View Modes**: Switch seamlessly between **3D Exploded View**, **Layer-by-Layer Peel Slider**, and **Categorized Parts Contact Sheet**.

### End-to-End Pipeline Breakdown (Real Output)

![4-Stage End-to-End Pipeline Breakdown](./docs/assets/pipeline_breakdown.jpg)

1. **Single 1920×1080 Flat Illustration** → 2. **BiRefNet Subject Cutout (`753×1023`) + Seamless Empty Background Plate** → 3. **Local See-through NF4 Decomposition (`1024px`, `7.88 GB` peak VRAM) + Safe-Dilation Native-Pixel Re-Projection (`98.0% IoU`, zero outline bleed)** → 4. **PSD2Live 3.14.0 Headless Auto-Rig (`.moc3` v5 + VTube Studio + WebGL Interactive Wallpaper)**.

## Pipeline Overview

```mermaid
flowchart LR
  subgraph S1["1. Artwork (Optional)"]
    A["OC Concept / Existing Art"] --> B["ComfyUI T2I (Anima / MOSS / SDXL)"]
    B --> C["Front Transparent PNG"]
  end

  subgraph S2["2. AI Split & Inpaint"]
    C --> D["ComfyUI-See-through (NF4 / BF16)"]
    D --> E["24-Layer PSD + Depth PSD"]
    C -. "Targeted repair" .-> F["Nano Banana 3 / GPT Image / Local Inpaint"]
    F -.-> G
  end

  subgraph S3["3. Native-Pixel Recovery"]
    E --> G["live2d-from-image (recover-single / register)"]
    C --> G
    G --> H["Full-Res Parts + layout.json"]
  end

  subgraph S4["4. Headless Auto-Rig"]
    H --> I["PSD2Live Headless MCP + validate-moc3"]
    I --> J[".moc3 + VTS + WebGL + MP4 + .psd2live"]
  end

  subgraph S5["5. Delivery Targets"]
    J --> O1["VTube Studio (Live Tracking)"]
    J --> O2["AITuber OnAir (AI VTuber)"]
    J --> O3["Wallpaper Engine / Lively (Live Wallpaper)"]
    E --> O3
    H -. "Pack adapter" .-> O4["Zero-SDK WebGL2 Desktop Pet"]
  end
```

## Quick Install

### Install into Your Agent
Copy this folder into your agent's skills directory:
- **Antigravity (Global)**: `~/.gemini/config/skills/oc-to-live2d/` (or workspace `.agents/skills/oc-to-live2d/`)
- **Codex / Cursor / Generic**: `<workspace>/.agents/skills/oc-to-live2d/` (or `~/.codex/skills/oc-to-live2d/`)

Or install directly via the skills CLI:
```bash
pnpm dlx skills add Rainfall66/oc-to-live2d --skill oc-to-live2d
```

### Configure Local Toolchain Paths
Copy `config.example.json` to `config.json` (git-ignored) **or** set environment variables:

```bash
export LIVE2D_PIPELINE_DIR="/path/to/live2d-from-image"
export PSD2LIVE_DIR="/path/to/PSD2Live"
export PSD2LIVE_VERSION="3.14.0"
export COMFYUI_DIR="/path/to/ComfyUI"   # optional, for local See-through
```

Verify your setup:
```bash
node scripts/check_env.mjs
```

## Example Usage (Human or Agent)

1. **Check environment**:
   ```bash
   node scripts/check_env.mjs --json
   ```
2. **Split a single illustration locally in ComfyUI**:
   - Load `workflows/seethrough_nf4_12g.json` (recommended for 8–12 GB CUDA GPUs) or `workflows/seethrough_bf16_offload.json` (full precision).
   - Run on a transparent front-facing PNG and click **Download PSD**.
3. **Recover native resolution, auto-rig, and export `.moc3` + VTube Studio + WebGL**:
   ```bash
   node scripts/build_oc.mjs \
     --image "./my_oc_rgba.png" \
     --psd "./seethrough_oc.psd" \
     --name "my_oc" \
     --out "./work/my_oc_v1"
   ```

## Upstream Ecosystem Credits

This skill orchestrates the following upstream projects (install them separately according to their own licenses; see [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) for full notices):
- [shitagaki-lab/see-through](https://github.com/shitagaki-lab/see-through) (Apache-2.0; weights subject to CreativeML Open RAIL++-M) & [jtydhr88/ComfyUI-See-through](https://github.com/jtydhr88/ComfyUI-See-through) (MIT)
- [24yearsold NF4 See-through Weights](https://huggingface.co/24yearsold/seethroughv0.0.2_layerdiff3d_nf4) & [Marigold NF4](https://huggingface.co/24yearsold/seethroughv0.0.1_marigold_nf4) (Apache-2.0 / CreativeML Open RAIL++-M)
- [ZhengPeng7/BiRefNet](https://github.com/ZhengPeng7/BiRefNet) (MIT) — local foreground/background subject matting
- [shino369/live2d-from-image](https://github.com/shino369/live2d-from-image) (MIT)
- [tsunehimatoi/psd2live](https://github.com/tsunehimatoi/psd2live) (GPL-3.0 desktop/CLI; MIT `runtime/` & `targets/web/` used in `docs/`)
- [shinshin86/aituber-onair](https://github.com/shinshin86/aituber-onair) (MIT)
- [Misakago/langcore-live2d-studio](https://github.com/Misakago/langcore-live2d-studio) (AGPL-3.0, documented as an external reference only — zero code bundled)

## License & Third-Party Notice

- **Original Work**: All original skill instructions, scripts, workflow templates, and demo page code in this repository are licensed under **[MITNC-1.0 (`LicenseRef-MITNC-1.0`)](./LICENSE)** — permissive MIT-style terms for everyone except Anthropic, PBC and its affiliates/models. See [`LICENSE`](./LICENSE) for full terms.
- **Bundled Third-Party Runtime (`docs/p2l.js`, `docs/p2l_runtime.wasm`)**: Derived from / built by [PSD2Live](https://github.com/tsunehimatoi/psd2live) (`targets/web/` and `runtime/`) and **remain under the upstream MIT License** (`Copyright (c) 2026 PSD2Live contributors`). Full license text and crate notices are in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md).
- **Trademarks & Formats**: This repository is an independent open-source project unaffiliated with **Live2D Inc.** and distributes **no Live2D Cubism SDK binaries, headers, or proprietary components**. `Live2D`, `Cubism`, `.moc3`, `VTube Studio`, and `Wallpaper Engine` are trademarks of their respective owners, referenced solely to describe format interoperability. Users exporting or commercially distributing `.moc3` files or AI model outputs are responsible for complying with the applicable EULAs and model licenses.
