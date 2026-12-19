# Layer Decomposition & Occluded-Area Inpainting Guide

Traditional Live2D art preparation spends most of its time separating overlapping parts and painting hidden surfaces underneath (forehead behind bangs, neck extending behind the jaw, continuous back hair, torso behind sleeves). Choose one of the three routes below.

## Comparison of Decomposition Routes

| Route | Tool / Model | Privacy & Cost | Best For | Key Caveat |
|---|---|---|---|---|
| **A. Local Semantic Split** | `ComfyUI-See-through` (LayerDiff 3D + Marigold + LaMa) | 100% local offline, $0 API cost | Primary workhorse for standard anime front illustrations (up to ~24 layers in one pass) | Native output is 1280px square-padded — always follow with `recover-single` native-pixel re-projection |
| **B. Cloud Multi-Layer Split** | Nano Banana 3 (Gemini image editing) | Cloud upload (ask user first) | Complex intertwined hair/ribbons, multi-layer headwear, or machines without a CUDA GPU | Inspect `overlap.png` for duplicated curls/accessories on adjacent layers |
| **C. Single-Layer Repair** | Local ComfyUI Inpainting (Anima / SDXL) or **GPT Image** (`background="transparent"`, `input_fidelity="high"`, explicit mask) | Local or Cloud | Fixing 1–2 defective occluded layers after Route A | Do **not** use GPT Image or T2I models to split 20+ layers in one prompt |

## Recommended Local Setup (ComfyUI-See-through)

1. Install custom node: `git clone https://github.com/jtydhr88/ComfyUI-See-through.git` into `ComfyUI/custom_nodes/`.
2. Install required Python packages into ComfyUI's Python environment without downgrading PyTorch:
   `diffusers>=0.37.0`, `peft>=0.18.0`, `accelerate>=0.20.0`, `opencv-python>=4.0.0`, `scikit-learn>=1.0.0`, `bitsandbytes>=0.49.2`, `matplotlib`.
3. Choose the bundled workflow from `workflows/`:
   - **8–12 GB VRAM**: `workflows/seethrough_nf4_12g.json` (NF4 4-bit quantized, ~8 GB VRAM, fast).
   - **12 GB VRAM (highest fidelity)**: `workflows/seethrough_bf16_offload.json` (BF16 + `group_offload=true`).
   - **16 GB+ VRAM**: `workflows/seethrough_bf16_offload.json` with `group_offload=false`.
4. Always feed a **transparent-background front-facing PNG** (`RGBA`). Click **Download PSD** on the `SeeThrough_SavePSD` node.

## Critical Layer QA Checklist Before Rigging
- **Neck extension**: Neck extends cleanly behind the chin/jawline so head tilt never reveals a gap.
- **Clean face base**: Forehead under bangs is filled smoothly with matching skin tone.
- **No duplicate strokes**: Check `overlap.png` after registration; delete duplicated front curls from the back-hair layer.
- **Intact micro-features**: Eyes (sclera, iris, lashes), brows, and mouth lines are crisp after `recover-single`.
