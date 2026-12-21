#!/usr/bin/env python3
"""
Clean native-pixel re-projection & Live2D layer preparation for See-through outputs.

Fixes common AI layer-splitting artifacts before PSD2Live rigging:
1. Enforces canonical back-to-front Live2D z-order (fixes V3 eyebrow/ear depth inversions).
2. Uses dilated upper-layer occlusion masks (default 6px) + eroded own-layer cores during
   native-pixel re-projection so foreground body/face/brow outlines never bleed into back hair or bangs.
3. Optionally merges subtle closed-smile mouths & tiny dot noses cleanly into `face` for live wallpapers
   (prevents auto-riggers from hiding thin closed smiles or over-shifting dot-nose patches).
4. Optionally softens dark baked bangs cast-shadows on the upper forehead of `face`.
"""

import argparse
import json
import os
import shutil
import cv2
import numpy as np
from PIL import Image


BASE_LAYER_SPEC = [
    ("back hair",  "back",        ["hair", "back"]),
    ("handwear-r", "arm_right",   ["arm", "right"]),
    ("legwear",    "legs",        ["legs"]),
    ("bottomwear", "skirt",       ["skirt", "bottom"]),
    ("topwear",    "torso",       ["top", "body"]),
    ("handwear-l", "arm_left",    ["arm", "left"]),
    ("neck",       "neck",        ["neck"]),
    ("ears-r",     "ear_right",   ["ear", "right"]),
    ("ears-l",     "ear_left",    ["ear", "left"]),
    ("face",       "face",        ["face"]),
    ("mouth",      "mouth",       ["mouth"]),
    ("nose",       "nose",        ["nose"]),
    ("eyewhite-r", "white_right", ["eye", "white", "right"]),
    ("eyewhite-l", "white_left",  ["eye", "white", "left"]),
    ("irides-r",   "iris_right",  ["eye", "iris", "right"]),
    ("irides-l",   "iris_left",   ["eye", "iris", "left"]),
    ("eyelash-r",  "lash_right",  ["eye", "lash", "right"]),
    ("eyelash-l",  "lash_left",   ["eye", "lash", "left"]),
    ("eyebrow-r",  "brow_right",  ["brow", "right"]),
    ("eyebrow-l",  "brow_left",   ["brow", "left"]),
    ("front hair", "fringe",      ["hair", "front"]),
    ("headwear",   "headwear",    ["accessory", "head"]),
    ("eyewear",    "eyewear",     ["accessory", "face"]),
    ("neckwear",   "neckwear",    ["accessory", "neck"]),
    ("tail",       "tail",        ["tail"]),
    ("wings",      "wings",       ["wings"]),
    ("objects",    "objects",     ["accessory"]),
]


def dilate_mask(mask_f, radius):
    k = radius * 2 + 1
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    return cv2.dilate(mask_f.astype(np.float32), kernel)


def erode_mask(mask_f, radius):
    k = radius * 2 + 1
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    return cv2.erode(mask_f.astype(np.float32), kernel)


def blur_mask(mask_f, sigma):
    return cv2.GaussianBlur(mask_f.astype(np.float32), (0, 0), sigmaX=sigma, sigmaY=sigma)


def load_full_layer(layers_dir, by_name, st_name, canvas_res, pad_w, pad_h, pad_x, pad_y, in_w, in_h):
    if st_name not in by_name:
        return None
    info = by_name[st_name]
    sq = Image.new("RGBA", (canvas_res, canvas_res), (0, 0, 0, 0))
    crop_im = Image.open(os.path.join(layers_dir, info["filename"])).convert("RGBA")
    sq.paste(crop_im, (int(info["left"]), int(info["top"])))
    sq_unscaled = sq.resize((pad_w, pad_h), Image.Resampling.LANCZOS)
    layer_full = sq_unscaled.crop((pad_x, pad_y, pad_x + in_w, pad_y + in_h))
    return np.array(layer_full, dtype=np.float32)


def soften_forehead_shadow(face_arr, fringe_arr, strength=0.72):
    fa = face_arr[..., 3] > 200
    if not np.any(fa):
        return face_arr
    ys, _ = np.where(fa)
    y_min, y_max = int(ys.min()), int(ys.max())
    face_h = max(1, y_max - y_min)

    fringe_cov = fringe_arr[..., 3] > 20
    clean_skin_zone = fa & (~fringe_cov)
    y_grid = np.arange(face_arr.shape[0])[:, None]
    sample_mask = clean_skin_zone & (y_grid >= y_min + int(face_h * 0.42)) & (y_grid <= y_min + int(face_h * 0.72))
    if np.sum(sample_mask) < 50:
        sample_mask = clean_skin_zone
    if np.sum(sample_mask) < 10:
        return face_arr

    skin_rgb = np.percentile(face_arr[sample_mask, :3], 72, axis=0)
    upper_zone = (y_grid <= y_min + int(face_h * 0.50)).astype(np.float32)
    upper_zone = blur_mask(upper_zone * fa.astype(np.float32), sigma=6.0)
    lum_diff = np.clip((skin_rgb.mean() - face_arr[..., :3].mean(axis=-1)) / 45.0, 0.0, 1.0)
    lift_weight = np.clip(upper_zone * lum_diff * strength, 0.0, 0.78)

    out = face_arr.copy()
    out[..., :3] = face_arr[..., :3] * (1.0 - lift_weight[..., None]) + skin_rgb[None, None, :] * lift_weight[..., None]
    return out


def main():
    ap = argparse.ArgumentParser(description="Clean native-pixel re-projection for See-through layers -> parts.json")
    ap.add_argument("--image", required=True, help="Original high-resolution transparent character PNG (RGBA)")
    ap.add_argument("--layers-dir", required=True, help="Directory containing See-through layers.json and PNGs")
    ap.add_argument("--out", required=True, help="Output directory for cleaned PNGs and parts.json")
    ap.add_argument("--name", default="character", help="Character model name in parts.json")
    ap.add_argument("--dilation-px", type=int, default=6, help="Upper-layer occlusion safety dilation in px (default: 6)")
    ap.add_argument("--merge-smile-nose", action="store_true", help="Bake subtle closed smile & dot nose into face (ideal for wallpapers)")
    ap.add_argument("--soften-forehead-shadow", action="store_true", help="Soften baked bangs shadow on upper forehead of face")
    args = ap.parse_args()

    if os.path.exists(args.out):
        shutil.rmtree(args.out)
    os.makedirs(args.out, exist_ok=True)

    with open(os.path.join(args.layers_dir, "layers.json"), "r", encoding="utf-8") as f:
        meta = json.load(f)

    ref_img = Image.open(args.image).convert("RGBA")
    in_w, in_h = ref_img.size
    ref_np = np.array(ref_img, dtype=np.float32)

    canvas_res = int(meta["width"])
    pad_w, pad_h = [int(v) for v in meta.get("pad_size", [max(in_w, in_h), max(in_w, in_h)])]
    pad_x, pad_y = [int(v) for v in meta.get("pad_pos", [(pad_w - in_w) // 2, (pad_h - in_h) // 2])]
    by_name = {l["name"]: l for l in meta["layers"]}

    active_spec = [
        item for item in BASE_LAYER_SPEC
        if not (args.merge_smile_nose and item[0] in ("mouth", "nose"))
    ]

    ordered_layers = []
    fringe_raw = None
    for st_name, part_id, tags in active_spec:
        arr = load_full_layer(args.layers_dir, by_name, st_name, canvas_res, pad_w, pad_h, pad_x, pad_y, in_w, in_h)
        if arr is None:
            continue
        alpha_thresh = 28.0 if part_id.startswith(("white_", "iris_", "lash_", "brow_")) else 16.0
        arr[arr[..., 3] < alpha_thresh, 3] = 0.0
        if not np.any(arr[..., 3] > 0):
            continue
        if part_id == "fringe":
            fringe_raw = arr.copy()
        ordered_layers.append([part_id, tags, arr])

    mouth_raw = load_full_layer(args.layers_dir, by_name, "mouth", canvas_res, pad_w, pad_h, pad_x, pad_y, in_w, in_h) if args.merge_smile_nose else None
    nose_raw = load_full_layer(args.layers_dir, by_name, "nose", canvas_res, pad_w, pad_h, pad_x, pad_y, in_w, in_h) if args.merge_smile_nose else None

    if args.soften_forehead_shadow and fringe_raw is not None:
        for item in ordered_layers:
            if item[0] == "face":
                item[2] = soften_forehead_shadow(item[2], fringe_raw)

    ref_alpha = ref_np[..., 3] / 255.0
    ref_solid = erode_mask((ref_alpha > 0.85).astype(np.float32), 1)
    occluded = np.zeros((in_h, in_w), dtype=np.float32)

    restored_arrays = [None] * len(ordered_layers)
    for i in range(len(ordered_layers) - 1, -1, -1):
        part_id, tags, arr = ordered_layers[i]
        a = arr[..., 3] / 255.0

        occ_safe = blur_mask(dilate_mask((occluded > 0.12).astype(np.float32), args.dilation_px), sigma=2.5)
        vis_safe = np.clip(1.0 - occ_safe, 0.0, 1.0)

        if part_id == "fringe":
            own_core = blur_mask(erode_mask((a > 0.90).astype(np.float32), 3), sigma=1.5)
            brow_mask = np.zeros((in_h, in_w), dtype=np.float32)
            for p_id, _, p_arr in ordered_layers:
                if p_id.startswith("brow_"):
                    brow_mask = np.maximum(brow_mask, (p_arr[..., 3] > 12).astype(np.float32))
            brow_excl = blur_mask(dilate_mask(brow_mask, 5), sigma=2.0)
            vis_safe = vis_safe * np.clip(1.0 - brow_excl, 0.0, 1.0)
        elif part_id.startswith(("white_", "iris_", "lash_", "brow_")):
            own_core = np.clip((a - 0.65) / 0.35, 0.0, 1.0)
        else:
            own_core = blur_mask(erode_mask((a > 0.85).astype(np.float32), 2), sigma=1.2)

        blend = np.clip(vis_safe * own_core * ref_solid, 0.0, 1.0)
        out_arr = arr.copy()
        out_arr[..., :3] = arr[..., :3] * (1.0 - blend[..., None]) + ref_np[..., :3] * blend[..., None]

        if part_id == "face" and args.merge_smile_nose:
            eye_excl = np.zeros((in_h, in_w), dtype=np.float32)
            for p_id, _, p_arr in ordered_layers:
                if p_id.startswith(("white_", "iris_", "lash_", "brow_")):
                    eye_excl = np.maximum(eye_excl, (p_arr[..., 3] > 15).astype(np.float32))
            eye_excl = blur_mask(dilate_mask(eye_excl, 5), sigma=2.0)
            for feat_raw, dil_r, blur_s in ((mouth_raw, 4, 2.5), (nose_raw, 2, 2.0)):
                if feat_raw is not None:
                    fm = (feat_raw[..., 3] > 20).astype(np.float32)
                    fm = blur_mask(dilate_mask(fm, dil_r), sigma=blur_s)
                    fm = np.clip(fm * (a > 0.85).astype(np.float32) * (1.0 - eye_excl) * vis_safe, 0.0, 1.0)
                    out_arr[..., :3] = out_arr[..., :3] * (1.0 - fm[..., None]) + ref_np[..., :3] * fm[..., None]

        occluded = occluded + a * (1.0 - occluded)
        restored_arrays[i] = (part_id, tags, out_arr.clip(0, 255).astype(np.uint8))

    ref_img.save(os.path.join(args.out, "front.png"))
    rows = []
    comp = Image.new("RGBA", (in_w, in_h), (0, 0, 0, 0))
    for part_id, tags, arr_u8 in restored_arrays:
        fname = f"{part_id}.png"
        im_out = Image.fromarray(arr_u8, mode="RGBA")
        im_out.save(os.path.join(args.out, fname))
        comp = Image.alpha_composite(comp, im_out)
        rows.append({"id": part_id, "file": fname, "tags": tags})

    parts_json = os.path.join(args.out, "parts.json")
    with open(parts_json, "w", encoding="utf-8") as f:
        json.dump({"name": args.name, "reference": "front.png", "layers": rows}, f, indent=2)

    comp.save(os.path.join(args.out, "composite_check.png"))
    m_ref = ref_np[..., 3] >= 128
    m_comp = np.array(comp)[..., 3] >= 128
    iou = float(np.logical_and(m_ref, m_comp).sum()) / max(1, float(np.logical_or(m_ref, m_comp).sum()))
    print(json.dumps({"ok": True, "layers": len(rows), "iou": round(iou, 4), "parts_json": parts_json}))


if __name__ == "__main__":
    main()
