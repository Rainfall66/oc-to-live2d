---
name: oc-to-live2d
description: >-
  End-to-end local-first AI pipeline for turning a single character illustration (OC)
  or layered PSD into a rigged Live2D Cubism 5 model (.moc3), VTube Studio package,
  interactive WebGL live wallpaper, or AITuber avatar using ComfyUI-See-through
  (or Nano Banana 3 / GPT Image single-layer repair), live2d-from-image native-pixel
  re-projection, and PSD2Live headless MCP. Use whenever the user wants to convert
  an OC/character illustration into Live2D, .moc3, VTube Studio, a 2.5D live wallpaper,
  or an AITuber avatar, or check/configure the required local toolchain.
---

# OC to Live2D — Local-First AI Production Skill

Turn a single character illustration (or layered PSD) into a production-ready **Live2D Cubism 5 model (`.moc3`)**, **VTube Studio package**, **interactive 2.5D live wallpaper**, or **AITuber avatar** with zero Live2D Cubism Editor requirement.

Core architectural principle: **use AI only where traditional Live2D is most labor-intensive (layer decomposition + occluded-area inpainting), restore 100% sharp original pixels on all visible regions via native-pixel re-projection, and compile deterministically via PSD2Live headless MCP.**

---

## Before Starting: Always Run Environment Check First

Never guess local paths or assume dependencies are installed. Run the bundled checker from the skill directory:

```bash
node scripts/check_env.mjs --json
```

Environment paths are resolved in order:
1. CLI flags (`--pipeline-dir`, `--psd2live-dir`, `--comfyui-dir`)
2. Environment variables (`LIVE2D_PIPELINE_DIR`, `PSD2LIVE_DIR`, `PSD2LIVE_VERSION`, `COMFYUI_DIR`)
3. Optional local `config.json` (copied from `config.example.json`; keep `config.json` untracked)

If required tools are missing, report the exact gaps from `check_env.mjs` and ask the user whether to install or configure them before running pipeline commands.

---

## 5-Stage End-to-End Pipeline

### Stage 1: Master Character Artwork (Skip if User Already Has Clean Art)
- Target input: a clean, symmetrical, front-facing A-pose or relaxed standing illustration with **transparent background (RGBA PNG)** and crisp lineart.
- Optional local generation: any anime T2I / layout model in ComfyUI (e.g., Anima, MOSS-Image, SDXL, FLUX).
- **16:9 Live Wallpaper Rule (Critical)**: Never feed a full 1920×1080 scenic illustration directly into See-through (it pads to square and loses character resolution, while background details corrupt semantic masks). Always run **subject-background separation first**:
  1. Cut out the character cleanly with ComfyUI's native **BiRefNet** (`LoadBackgroundRemovalModel` + `RemoveBackground`) and crop to the character's tight bounding box (+24px padding), saving coordinates in `crop_meta.json`.
  2. Inpaint the empty 16:9 background plate cleanly (semantic editing via Nano Banana 3 gives seamless railings/horizons in 1 call; local ComfyUI Inpaint works fully offline).
  3. Run See-through on the tight character crop, rig via PSD2Live, and re-mount `export_web/` back at the exact `crop_meta.json` percentage coordinates over the clean background.

### Stage 2: Layer Decomposition & Occluded-Area Inpainting
Choose the route that fits the user's hardware, privacy preference, and artwork complexity. Read [references/layer_decomposition.md](./references/layer_decomposition.md) for full details.

1. **Route A — Local Offline (Recommended when CUDA GPU >= 8–12 GB is available)**:
   - Use **`ComfyUI-See-through`** (`jtydhr88/ComfyUI-See-through`, powered by LayerDiff 3D + anime-tuned Marigold Depth + LaMa).
   - Provide the bundled workflow JSON from `workflows/`:
     - `workflows/seethrough_nf4_12g.json`: NF4 4-bit quantized (~8 GB VRAM, fast, recommended default for 8–12 GB GPUs).
     - `workflows/seethrough_bf16_offload.json`: full BF16 precision + `group_offload` (~7.3 GB reserved VRAM, 2–3x slower, best for final master export).
   - Output: multi-layer semantic `.psd` (up to ~24 layers) + optional `Depth PSD`.
2. **Route B — Cloud Multi-Layer Split (Complex overlaps or no CUDA GPU)**:
   - Use **Nano Banana 3** (3–6 registered transparent PNG layers per pass + `parts.json` map) when the user explicitly approves sending the artwork to a cloud model.
3. **Route C — Targeted Single-Layer Repair (Hybrid Polish)**:
   - When only 1–2 occluded layers have artifacts after See-through, repair those layers individually using local ComfyUI Inpainting (mask-only) or **GPT Image** (`background="transparent"`, `input_fidelity="high"`, explicit mask). Never use GPT Image to split 20+ layers in a single prompt.

### Stage 3: Native-Pixel Re-Projection & Registration
AI layer splitters typically operate at 1024–1280px and can introduce subtle lineart blur, outline bleed, or pixel drift. Always recover native resolution before rigging:
- From a **See-through `.psd` + original high-res PNG**: run `recover-single` via `build_oc.mjs`.
- From **See-through exported PNG layers + `layers.json`** (recommended for clean edge control & live wallpapers): run `python scripts/prepare_seethrough_parts.py --image <char_rgba.png> --layers-dir <seethrough_dir> --out <parts_dir> --name <oc_name> --merge-smile-nose --soften-forehead-shadow`. This enforces canonical back-to-front z-order (fixing V3 eyebrow/ear inversions), dilates upper occlusion masks by 6px so foreground body/face outlines never bleed into back hair or bangs, softens baked forehead shadows, and optionally bakes thin closed smiles & dot noses onto `face` so auto-riggers do not hide or over-shift them.
- From **registered PNG layers (`parts.json`)**: run `rig register` and inspect `composite.png` and `overlap.png` (check IoU and RGB MAE; ensure no duplicated curls/accessories appear on two layers).

### Stage 4: Headless Auto-Rigging, Compilation & Validation
Use the bundled deterministic wrapper instead of hand-assembling long shell commands:

```bash
# Single image + See-through PSD -> full .moc3 / VTube Studio / WebGL / GIF build
node scripts/build_oc.mjs \
  --image "/path/to/character_rgba.png" \
  --psd "/path/to/seethrough.psd" \
  --name "my_oc" \
  --out "/path/to/work/my_oc_v1"

# Existing clean layered PSD (artist-drawn or already repaired) -> direct rig
node scripts/build_oc.mjs \
  --psd "/path/to/artist_layered.psd" \
  --direct-psd \
  --name "my_oc" \
  --out "/path/to/work/my_oc_v1"

# Pre-registered PNG parts map (e.g., Nano Banana 3 parts.json) -> register + rig
node scripts/build_oc.mjs \
  --parts-map "/path/to/parts.json" \
  --name "my_oc" \
  --out "/path/to/work/my_oc_v1"
```

The wrapper runs `live2d-from-image` + `PSD2Live` headless MCP and automatically validates the exported `export_moc3/` manifest, `.moc3` header, textures, expressions, and `physics3.json` output bindings.

### Stage 5: Visual QA & Target Delivery
Before declaring success, ALWAYS inspect:
1. `export_report.json` (`moc3_validation.ok == true`, `vts_validation.ok == true`, zero unexpected dropped losses, empty `physics_unmatched_outputs`).
2. Rendered pose sheets (`poses_full.png`, `poses_face*.png`) for neck gaps, eye blink ghosting, double mouth lines, or detached hair/accessories.
3. Deliver to the user's chosen destination(s) using [references/export_targets.md](./references/export_targets.md):
   - **VTube Studio**: copy `export_vtube-studio/` directly into VTS's `Live2DModels/` folder.
   - **AITuber / AI Companion**: load `export_moc3/` (or layered `.psd`) into `shinshin86/aituber-onair` (`react-live2d-app` / `react-psd-app`).
   - **2.5D Live Wallpaper**: load `export_web/index.html` into Wallpaper Engine or Lively Wallpaper, import `Depth PSD` into Wallpaper Engine Editor, or render a looping 60fps MP4.
   - **Desktop Pet / Zero-SDK Web**: adapt exported RGBA parts into a decoupled character pack for WebGL2 viewers such as `langcore-live2d-studio`.

---

## Quality Gates & Safety Rules

1. **Privacy First**: Never upload user OC artwork to any external API or cloud demo without explicit user permission.
2. **Fresh Output Directories**: Always write each iteration into a new output directory (`v1`, `v2`, ...) so previous exports and `.psd2live` hand edits are never overwritten.
3. **Never Claim Unverified Exports**: Only report a build as ready after `validate-moc3` returns `"ok": true` and pose sheets have been inspected.
4. **Cross-Platform Hygiene**: Never hardcode user-specific paths, proxy ports, or API keys into scripts or configs. Consult [references/troubleshooting.md](./references/troubleshooting.md) when hitting VRAM limits, JVM locale mismatches, or proxy errors.
