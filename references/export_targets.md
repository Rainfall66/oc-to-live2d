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
- **Interactive Desktop Wallpaper (Recommended)**: Drag `<out_dir>/rig/export_web/index.html` into **Wallpaper Engine** (Web wallpaper type) or open-source **Lively Wallpaper** for crisp vector-sharp resolution, mouse gaze follow, and live hair physics.
- **Wallpaper Engine 2.5D Editor**: Use the **Download Depth PSD** output from `ComfyUI-See-through` directly inside Wallpaper Engine's built-in editor to add parallax depth, water/hair shake effects, and ambient particles.
- **60fps Seamless Looping Video (Mobile Lock Screen / Low-CPU Desktop)**: Use the `live2d-from-image` deterministic 60fps capture workflow or PSD2Live's FFmpeg export (`export_gif/` or MP4/WebM).
- **Tip for scenic illustrations**: Separate the character from the scene background, inpaint the background hole with a local model (e.g., Anima / SDXL Inpaint), and composite the animated character back over the clean background.

## 4. Zero-SDK Web Showcase & Transparent Desktop Pet
- **Project**: `https://github.com/Misakago/langcore-live2d-studio` (AGPL-3.0 code)
- **How to connect**: Export character RGBA parts matching the studio's decoupled `src/characters/<id>/pack.json` + `schema: 2` `rig.json` specification to run a zero-Cubism-SDK WebGL2 viewer with local MediaPipe ARKit 52 privacy tracking and an always-on-top click-through Electron desktop pet.
- **License reminder**: Check AGPL-3.0 obligations before hosting modified code publicly; do not redistribute third-party character art assets.
