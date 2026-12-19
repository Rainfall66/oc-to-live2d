# Cross-Platform Troubleshooting

## 1. VRAM Out-of-Memory (OOM) in ComfyUI-See-through
Apply in order from least to most speed impact:
1. Close other GPU-heavy apps or unload idle ComfyUI checkpoints before running See-through.
2. Keep `cache_tag_embeds = true` (saves ~2 GB VRAM with zero speed penalty).
3. Set `resolution_depth = 768` (must be a multiple of 64; saves VRAM with negligible quality loss).
4. Use `workflows/seethrough_nf4_12g.json` (`quant_mode = "nf4"`, requires `bitsandbytes >= 0.49.2`).
5. If running unquantized BF16 on 8–12 GB GPUs, set `group_offload = true` (requires `diffusers >= 0.37.0`; peaks around ~7.3 GB reserved VRAM at ~2–3x slower speed).

## 2. Network / HuggingFace / Package Downloads Failing Behind Proxy
- Ensure `HTTP_PROXY` and `HTTPS_PROXY` are set in the shell environment before running `pnpm`, `uv`, or ComfyUI's first model download.
- Once See-through weights are downloaded into `ComfyUI/models/SeeThrough/`, you may set `auto_download = false` to run 100% offline.

## 3. PSD2Live Deformer Names Vary by OS Language (JVM Locale)
- PSD2Live names auto-generated deformers according to the system JVM locale (e.g., Chinese, Japanese, or English).
- If a custom `post_rig.json` targets specific deformer names from another machine's locale, either align the deformer names with `overview.json` or pin the JVM locale (`-Duser.language=en -Duser.country=US` / `ja`) when invoking PSD2Live MCP.

## 4. `validate-moc3` Fails with Deformer ID Truncation Warnings
- Upgrade to **PSD2Live 3.14.0+**, which resolves the older 3.8.4–3.10.0 64-byte deformer ID truncation warnings.
- If stuck on an older PSD2Live release, inspect `export_report.json` first and only pass `--allow-deformer-renames` after confirming no parameter or physics outputs were dropped.

## 5. Blurred Lineart or Duplicated Hair Strands After AI Splitting
- **Blurred lineart**: Never feed raw 1280px See-through layers directly into rigging; always run `build_oc.mjs` with `--image <original_highres.png> --psd <seethrough.psd>` so `recover-single` re-projects native pixels onto visible regions.
- **Double lines / ghosts during head turn**: Inspect `prepared/overlap.png` and `rig/poses_full.png`. Remove duplicated foreground curls from the backing layer before re-running `build_oc.mjs` into a fresh output directory.

## 6. Windows PowerShell Specifics
- `scripts/build_oc.mjs` invokes `pnpm.cmd` directly with argument arrays to avoid PowerShell comma-splitting and quoting issues. Prefer running `node scripts/build_oc.mjs ...` over manually typing raw `uv run ...` commands in PowerShell.
- On npm 12+, if `npm install -g pnpm@latest` skips its install script and `pnpm --version` prints empty output, rerun `npm install -g pnpm@latest --allow-scripts=pnpm`.
