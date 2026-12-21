# Delivery Targets Guide (1 Asset → 4 Destinations)

After `scripts/build_oc.mjs` completes and `validate-moc3` returns `"ok": true`, one build produces multiple ready-to-use formats under `<out_dir>/rig/`.

## 1. Live VTuber Tracking — VTube Studio
- **Artifact**: `<out_dir>/rig/export_vtube-studio/`
- **How to use**: Copy the entire folder into VTube Studio's `Live2DModels/` directory and load the model inside VTube Studio.
- **Notes**: Includes `.moc3`, `.model3.json`, `.physics3.json`, texture atlases, and `.vtube.json` input mappings (including `VoiceA/I/U/E/O` lip-sync). Always calibrate camera/microphone tracking inside VTube Studio before live broadcast.

## 2. AI VTuber / Conversational Character — AITuber OnAir
- **Project**: `https://github.com/shinshin86/aituber-onair` (MIT License)
- **Scaffold**: `npm create aituber-onair@latest my-aituber`
- **How to connect**:
  - Choose the **Live2D** template (`react-live2d-app`) and load `<out_dir>/rig/export_moc3/` (containing `.model3.json`) for audio-driven lip-sync + LLM chat + TTS + memory + YouTube/Twitch comment reactions.
  - Alternatively, choose the **PSD** template (`react-psd-app`) to load a layered `.psd` directly on Canvas.

## 3. 2.5D Interactive Live Wallpaper / Mobile Lock Screen
Three options depending on the target device:
- **Interactive 16:9 Live2D Web Wallpaper (Recommended — see live demo in `docs/`)**:
  - Separate the character from the 16:9 scene first (BiRefNet cutout + tight crop with `crop_meta.json`), inpaint a spotless 1920×1080 background plate, rig the tight crop via `PSD2Live`, then composite `export_web/` (`p2l.js` + `p2l_runtime.wasm` + `layout.p2lrt`) back at the exact percentage coordinates over the clean background.
  - **Wallpaper Polish Tricks**:
    - Expand the Live2D canvas width symmetrically around the character center (keeping height exact) so flowing long hair never clips at the canvas edge while preserving 1:1 scale.
    - Disable PSD2Live's coupled `LOOK` behavior (`player.behaviors(1 | 2)`) and drive `ParamEyeBallX/Y` (+ `ParamEyeBallLX/RX` + `ParamEyeBallForm` jelly bounce) independently at full range while keeping `ParamAngleX/Y` to a graceful ±9°/±6° delayed follow — lively gaze with zero extreme-side-turn plane separation.
    - Add a root-pinned traveling S-wave vertex deformer over high-density hair (`ArtMeshBackHair`, `ArtMeshFrontHair` + see-through companion mesh) and skirt (`ArtMeshBottomwear`) meshes synchronized with Canvas stardust / sakura petal particles and mouse-swipe wind impulses.
  - Include a Wallpaper Engine `project.json` (`"type": "web"`) so the folder loads directly into **Wallpaper Engine** or open-source **Lively Wallpaper**.
- **Wallpaper Engine 2.5D Editor**: Use the **Download Depth PSD** output from `ComfyUI-See-through` directly inside Wallpaper Engine's built-in editor to add parallax depth, water/hair shake effects, and ambient particles.
- **60fps Seamless Looping Video (Mobile Lock Screen / Low-CPU Desktop)**: Use the `live2d-from-image` deterministic 60fps capture workflow or PSD2Live's FFmpeg export (`export_gif/` or MP4/WebM).

## 4. Zero-SDK Web Showcase & Transparent Desktop Pet
- **Project**: `https://github.com/Misakago/langcore-live2d-studio` (AGPL-3.0 code)
- **How to connect**: Export character RGBA parts matching the studio's decoupled `src/characters/<id>/pack.json` + `schema: 2` `rig.json` specification to run a zero-Cubism-SDK WebGL2 viewer with local MediaPipe ARKit 52 privacy tracking and an always-on-top click-through Electron desktop pet.
- **License reminder**: Check AGPL-3.0 obligations before hosting modified code publicly; do not redistribute third-party character art assets.
