# Cross-Platform Troubleshooting

## 1. VRAM Out-of-Memory (OOM) or Windows Shared-VRAM Spill in ComfyUI-See-through
Apply in order from least to most speed impact:
1. Close other GPU-heavy apps or call ComfyUI `/free` (`unload_models=true`) before running See-through.
2. Keep `cache_tag_embeds = true` (saves ~2 GB VRAM with zero speed penalty).
3. **12 GB GPUs on Windows (WDDM)**: If desktop apps occupy ~1.5–2 GB VRAM, `resolution = 1280` can push total usage to ~11.8 GB and silently spill into shared system RAM (slowing 5–10×). Use **`resolution = 1024`**, **`num_inference_steps = 20`**, and **`resolution_depth = 512`–`768`** (must be a multiple of 64) with NF4 (`group_offload = false`) — peaks safely at **~7.9 GB reserved VRAM** with zero spill and ~4 min total runtime.
4. **Never enable `group_offload = true` with `quant_mode = "nf4"` on Windows**: `bitsandbytes` 4-bit modules + diffusers group offload can trigger CUDA illegal memory access. Use `group_offload = true` only with unquantized BF16 (`diffusers >= 0.37.0`).

## 2. Offline Loading Error: `frankjoshua/juggernautXL_version6Rundiffusion` Missing `scheduler_config.json`
- Some versions of `ComfyUI-See-through` pass `scheduler=None` into `KDiffusionStableDiffusionXLPipeline.from_pretrained`, which causes `diffusers` to fetch an external scheduler repo from HuggingFace even when the local model directory already contains `scheduler/scheduler_config.json`.
- Fix: Explicitly load `DPMSolverMultistepScheduler.from_pretrained(pretrained, subfolder="scheduler", local_files_only=True)` and pass `scheduler=scheduler` into `from_pretrained` (note: simply omitting `scheduler` fails under `diffusers >= 0.43` due to untyped `scheduler=None`).

## 3. Network / HuggingFace / Package Downloads Failing Behind Proxy
- Ensure `HTTP_PROXY` and `HTTPS_PROXY` are set in the shell environment before running `pnpm`, `uv`, or ComfyUI's first model download.
- If `huggingface_hub` hits cache permission errors (`WinError 5`) or Xet proxy stalls, point `HF_HOME` / `HUGGINGFACE_HUB_CACHE` to a writable drive and set `HF_HUB_DISABLE_XET=1`.
- Once See-through weights are downloaded into `ComfyUI/models/SeeThrough/`, you may set `auto_download = false` to run 100% offline.

## 4. PSD2Live Deformer Names Vary by OS Language (JVM Locale)
- PSD2Live names auto-generated deformers according to the system JVM locale (e.g., Chinese, Japanese, or English).
- If a custom `post_rig.json` targets specific deformer names from another machine's locale, either align the deformer names with `overview.json` or pin the JVM locale (`-Duser.language=en -Duser.country=US` / `ja`) when invoking PSD2Live MCP.

## 5. `validate-moc3` Fails with Deformer ID Truncation Warnings
- Upgrade to **PSD2Live 3.14.0+**, which resolves the older 3.8.4–3.10.0 64-byte deformer ID truncation warnings.
- If stuck on an older PSD2Live release, inspect `export_report.json` first and only pass `--allow-deformer-renames` after confirming no parameter or physics outputs were dropped.

## 6. Blurred Lineart, Body Outlines Bleeding Into Hair, or Vanishing Closed Smiles
- **Body/face outlines bleeding into back hair or brows bleeding into bangs**: Raw pixel re-projection without upper-mask dilation copies foreground anti-aliased outlines onto underlying layers. Use `scripts/prepare_seethrough_parts.py` (`--dilation-px 6`), which dilates upper occlusion masks and erodes own-layer edges during re-projection.
- **Thin closed smile disappears or tiny dot nose drifts during head turns**: Pass `--merge-smile-nose` to `scripts/prepare_seethrough_parts.py` for wallpaper characters (bakes crisp original smile & dot nose onto `face` instead of letting auto-riggers split a thin closed line into open lips or apply excessive 3D nose parallax).
- **Double lines / ghosts during head turn**: Inspect `prepared/overlap.png` and `rig/poses_full.png`. Remove duplicated foreground curls from the backing layer before re-running `build_oc.mjs` into a fresh output directory.

## 7. Windows PowerShell Specifics
- `scripts/build_oc.mjs` invokes `pnpm` via `cmd.exe` cleanly to avoid PowerShell quoting issues. Prefer running `node scripts/build_oc.mjs ...` over manually typing raw `uv run ...` commands in PowerShell.
- On npm 12+, if `npm install -g pnpm@latest` skips its install script and `pnpm --version` prints empty output, rerun `npm install -g pnpm@latest --allow-scripts=pnpm`.
