<p align="center">
  <a href="./README.md">English</a> · <strong>简体中文</strong>
</p>

# OC to Live2D — 跨 Agent 本地优先 Live2D 生产工作流 Skill

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](./LICENSE)
[![在线交互演示](https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E6%BC%94%E7%A4%BA-GitHub%20Pages-6366f1?logo=githubpages&logoColor=white)](https://rainfall66.github.io/oc-to-live2d/)
[![19层PSD分层拆解](https://img.shields.io/badge/19%E5%B1%82PSD-3D%E7%88%86%E7%82%B8%E6%8B%86%E8%A7%A3-ec4899?logo=adobephotoshop&logoColor=white)](https://rainfall66.github.io/oc-to-live2d/layers.html)

一套**不挑模型、100% 本地优先**的开放标准 Agent Skill：把一张平面角色立绘（OC）或分层 PSD，全自动转化为标准 **Live2D Cubism 5 模型（`.moc3`）**、**VTube Studio 直装包**、**2.5D 交互式动态壁纸**或 **AITuber 虚拟主播形象**——**全程无需购买或打开 Live2D Cubism Editor**。

兼容 **Antigravity、Codex、Cursor、Copilot CLI** 等支持标准 `SKILL.md` 规范的非 Anthropic 系 AI Agent。

---

## 在线交互式实测展示（GitHub Pages）

👉 **[点击直接在线试玩：1920×1080 Live2D 交互式动态壁纸 Demo](https://rainfall66.github.io/oc-to-live2d/)**

[![1920×1080 Live2D 交互式动态壁纸实拍截图](./docs/assets/demo_live.jpg)](https://rainfall66.github.io/oc-to-live2d/)

本演示完全由**单张 1920×1080 平面 RGB 插画**通过本 Skill 跑通生成（零 Live2D Cubism Editor 手工绑定），打开网页即可直接交互体验：
- **眼头解耦追踪 + 果冻眼**：鼠标移动时眼神率先满幅灵动跟随，头部慢半拍优雅微跟，避免自动绑定大侧脸割裂；
- **多束 S 形行波海风飘发**：发根锁死、发尾随阵风与裙摆呈 S 形波浪飘扬，**快速划过鼠标可以拂起长发**；
- **2.5D 景深视差 & 双粒子特效**：右下角可实时切换「黄昏星尘 / 樱花飘落」、调节海风强弱/转头幅度/表情与动作，按 **`H`** 键一键隐藏控制栏；
- **直接导入 Wallpaper Engine**：`docs/` 目录下已内置标准 `project.json`（网页壁纸格式），拖进 Wallpaper Engine 或 Lively Wallpaper 即可设为桌面动态壁纸。

### 独立人物 19 层 PSD 交互式拆解视图（3D 爆炸图 / 零件表）

👉 **[点击直接体验：19 层人物 PSD 交互式分层拆解视图](https://rainfall66.github.io/oc-to-live2d/layers.html)**

[![独立人物 19 层 PSD 交互式 3D 爆炸视图实拍](./docs/assets/layers_exploded.jpg)](https://rainfall66.github.io/oc-to-live2d/layers.html)

把单图拆出的 **19 个原生高清真透明 RGBA 人物图层**（`753×1023`、`IoU 98.0%`、全套透明 WebP 仅 `233 KB`）独立做成可交互的网页版 PSD 检视器：
- **3D 爆炸视图**：左键 3D 自由旋转、滚轮缩放、实时拖动「爆炸间距（0% 完美合拢 ↔ 100% 3D 展开）」，支持一键 **▶ 逐层装配动画**；
- **Photoshop 风格图层堆栈**：从顶层 `#19 前发刘海` 到底层 `#01 后发` 完整列表，支持单层显隐（👁）、独奏（`S`）、悬停高亮透视，以及**一键检视 AI 透视补绘预设**（「掀开刘海看额头」「透视后发补全」「仅看五官拆件」）；
- **三大展示模式自由切换**：**3D 爆炸视图** / **逐层装配切片滑块（1→19 层）** / **分类平铺零件表**，并与 Live2D 动态壁纸演示页一键互跳。

### 单图到成品 4 步实测拆解对比

![单图到交互式 Live2D 动态壁纸 4 步实测拆解](./docs/assets/pipeline_breakdown.jpg)

1. **单张 1920×1080 平面原图**（无分层 PSD）→ 2. **景人分离**（BiRefNet 紧致人物抠图 `753×1023` + 无缝 1080p 纯背景补全）→ 3. **本地 See-through NF4 拆层**（`1024px` 峰值显存仅 `7.88 GB` + `scripts/prepare_seethrough_parts.py` 6px 安全膨胀重投影，**IoU 98.0%**，零轮廓残影）→ 4. **PSD2Live 3.14.0 无头自动绑定**（同步产出 `.moc3` v5、VTube Studio 包与 WebGL 实时动态壁纸）。

---

## 核心思路

传统 Live2D 制作最贵、最耗时的环节是**立绘拆层**与**遮挡补绘**（刘海后的额头、下巴后的脖子、头发后的躯干和后发）。本工作流的解法是：

1. **AI 只干最费人力的活**：用本地开源 **See-through**（或云端 Nano Banana 3）自动拆分语义图层并补绘遮挡区；
2. **原生像素重投影保画质**：凡是原画原本可见的区域，全部贴回原始高清立绘像素，消除 AI 拆层发糊；
3. **无头自动绑定编译**：通过 **PSD2Live Headless MCP** 自动建网格、物理、表情和校验，直接输出标准 `.moc3`；
4. **一套资产多端复用**：一次跑完同时拿到直播皮套、AI 主播素材、交互式动态壁纸与可二次精修的 `.psd2live` 工程。

---

## 全流程导图

```mermaid
flowchart TD
  subgraph S1["1. OC 母图准备（已有手绘立绘可跳过）"]
    A["OC 设定 / 已有立绘"] --> B["ComfyUI 文生图（Anima / MOSS / SDXL）"]
    B --> C["高清正面 A-pose 透明背景 PNG"]
  end

  subgraph S2["2. AI 语义拆层与透视补绘"]
    C --> D["ComfyUI-See-through（NF4 / BF16）：LayerDiff 3D + Marigold + LaMa"]
    D --> E["最多 24 层分层 PSD + 深度 Depth PSD"]
    C -. "极复杂发饰/遮挡精修" .-> F["Nano Banana 3 / GPT Image / 局部 Inpaint"]
    F -.-> G
  end

  subgraph S3["3. 高清原生像素重投影与配准"]
    E --> G["live2d-from-image（recover-single / rig register）"]
    C --> G
    G --> H["原画高清 parts/*.png + layout.json + 叠图质检"]
  end

  subgraph S4["4. 无头自动绑定与标准编译"]
    H --> I["PSD2Live Headless MCP + validate-moc3 严格校验"]
    I --> J["Cubism 5 .moc3 + VTube Studio 包 + WebGL + MP4 + .psd2live"]
  end

  subgraph S5["5. 一套资产，四大落地出口"]
    J --> O1["VTube Studio（真人套皮直播 / 录屏）"]
    J --> O2["AITuber OnAir（LLM + TTS + 记忆 + 弹幕 AI 主播）"]
    J --> O3["Wallpaper Engine / Lively（交互式动态壁纸 / 60fps 锁屏）"]
    E --> O3
    H -. "按角色包适配" .-> O4["LangCore Live2D Studio（零 SDK 透明桌宠）"]
  end
```

---

## 五阶段工具清单

| 阶段 | 做什么 | 用到什么 | 产出物 |
|---|---|---|---|
| **1. 母图准备**（可选） | 生成或整理对称正面透明立绘 | ComfyUI + Anima / MOSS-Image / SDXL 等 | 高清透明立绘 `.png` |
| **2. 拆层与补绘** | 语义拆件、深度排序、透视补全遮挡区 | `ComfyUI-See-through`（内置 8–12G 显卡 NF4 模板 & BF16 模板）；复杂局部可用 Nano Banana 3 / GPT Image 辅助 | 最多 ~24 层 `.psd` + `Depth PSD` |
| **3. 原画复原** | 将 1280px 拆层映射回原图高清像素并校验重影 | `live2d-from-image`（`recover-single` / `rig register`） | 高清分件 PNG + `layout.json` |
| **4. 自动绑定** | 无头自动建网格、变形器、物理、表情与格式校验 | `PSD2Live`（推荐 `3.14.0+`） | `.moc3`、`export_vtube-studio/`、`export_web/`、`.psd2live` |
| **5. 多端落地** | 直播套皮 / AI 对话主播 / 动态壁纸 / 透明桌宠 | VTube Studio / AITuber OnAir / Wallpaper Engine / LangCore Studio | 最终可用成品 |

---

## 快速安装

### 1. 安装 Skill 到你的 AI Agent

使用 skills CLI 一键安装：
```bash
pnpm dlx skills add Rainfall66/oc-to-live2d --skill oc-to-live2d
```

或手动克隆/复制本仓库到对应 Agent 的 Skills 目录：
- **Antigravity**：`~/.gemini/config/skills/oc-to-live2d/`（全局）或项目 `.agents/skills/oc-to-live2d/`
- **Codex / Cursor / 通用**：`<工作区>/.agents/skills/oc-to-live2d/`（或 `~/.codex/skills/oc-to-live2d/`）

### 2. 准备本地依赖工具

- **基础运行环境（绑定导出必需，无需独显）**：
  - `Node.js >= 24`、`pnpm >= 12.14.0`、`uv >= 0.9.17`（自动托管隔离 Python 3.12）
  - 克隆 [`shino369/live2d-from-image`](https://github.com/shino369/live2d-from-image) 并执行 `pnpm install`
  - 下载 [`tsunehimatoi/psd2live`](https://github.com/tsunehimatoi/psd2live/releases) 便携版（推荐 `3.14.0+` `portable-ffmpeg`，自带 Java 运行时，免装 JDK）
- **本地离线拆层（可选，需 8–12 GB+ CUDA N 卡）**：
  - 在 ComfyUI 中安装 [`jtydhr88/ComfyUI-See-through`](https://github.com/jtydhr88/ComfyUI-See-through)
  - 直接导入本仓库 `workflows/` 下的两套工作流之一：
    - `workflows/seethrough_nf4_12g.json`：NF4 4-bit 量化，~8 GB 显存，速度快（8–12 GB 显卡主力推荐）
    - `workflows/seethrough_bf16_offload.json`：BF16 原精度 + 分组卸载，适合终稿精出

### 3. 配置本机路径并自检

复制 `config.example.json` 为 `config.json`（已被 `.gitignore` 忽略，不会上传）填入你的工具路径，或设置环境变量：

```bash
export LIVE2D_PIPELINE_DIR="/path/to/live2d-from-image"
export PSD2LIVE_DIR="/path/to/PSD2Live"
export PSD2LIVE_VERSION="3.14.0"
export COMFYUI_DIR="/path/to/ComfyUI"   # 可选，本地拆层时填写
```

运行零依赖环境体检脚本：
```bash
node scripts/check_env.mjs
```

---

## 一键运行示例（人或 Agent 均适用）

1. 在 ComfyUI 加载 `workflows/seethrough_nf4_12g.json`，放入透明背景正面立绘 PNG，跑完点 **Download PSD** 保存分层文件。
2. 执行封装脚本，自动完成「原画高清像素重投影 → PSD2Live 无头绑定 → `.moc3` 严格校验」：

```bash
# 模式一：单张高清原图 + See-through 拆层 PSD（最常用）
node scripts/build_oc.mjs \
  --image "./my_oc_rgba.png" \
  --psd "./seethrough_oc.psd" \
  --name "my_oc" \
  --out "./work/my_oc_v1"

# 模式二：已有画师手绘好的高清分层 PSD（直接绑定）
node scripts/build_oc.mjs \
  --psd "./artist_layered.psd" \
  --direct-psd \
  --name "my_oc" \
  --out "./work/my_oc_v1"

# 模式三：Nano Banana 3 等外部拆出的分件 PNG + parts.json
node scripts/build_oc.mjs \
  --parts-map "./parts.json" \
  --name "my_oc" \
  --out "./work/my_oc_v1"
```

也可以直接对已安装本 Skill 的任意 Agent 说：
> “用 `oc-to-live2d` 检查我的环境，并把这张 OC 立绘做成 Live2D 模型和动态壁纸。”

---

## 目录说明

- [`SKILL.md`](./SKILL.md)：面向 AI Agent 的标准编排指令与质检门禁
- [`scripts/check_env.mjs`](./scripts/check_env.mjs)：跨平台环境体检（支持 `--json`）
- [`scripts/prepare_seethrough_parts.py`](./scripts/prepare_seethrough_parts.py)：See-through 图层安全膨胀重投影与壁纸脸部优化脚本
- [`scripts/build_oc.mjs`](./scripts/build_oc.mjs)：跨平台一键复原、绑定与 `.moc3` 校验封装脚本
- [`docs/`](./docs/)：GitHub Pages 在线 1920×1080 Live2D 交互式动态壁纸实测演示（兼容 Wallpaper Engine）
- [`workflows/`](./workflows/)：适配 8–12 GB 与高显存的 ComfyUI-See-through 工作流模板
- [`references/layer_decomposition.md`](./references/layer_decomposition.md)：拆层三路线对比与质检清单
- [`references/export_targets.md`](./references/export_targets.md)：VTube Studio / AITuber OnAir / 动态壁纸 / 透明桌宠接入指南
- [`references/troubleshooting.md`](./references/troubleshooting.md)：显存 OOM、代理、JVM 语言、重影等常见问题排查

---

## 致谢与上游开源项目

本 Skill 编排并衔接了以下优秀上游项目与模型权重（除 `docs/` 演示页内联的 MIT 运行时外，其余项目均未打包在本仓库内，请按各自协议单独安装与使用；完整第三方声明见 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)）：
- [shitagaki-lab/see-through](https://github.com/shitagaki-lab/see-through)（Apache-2.0；模型权重同时受 CreativeML Open RAIL++-M 限制）& [jtydhr88/ComfyUI-See-through](https://github.com/jtydhr88/ComfyUI-See-through)（MIT）
- [24yearsold See-through NF4 量化权重](https://huggingface.co/24yearsold/seethroughv0.0.2_layerdiff3d_nf4) & [Marigold NF4](https://huggingface.co/24yearsold/seethroughv0.0.1_marigold_nf4)（Apache-2.0 / CreativeML Open RAIL++-M）
- [ZhengPeng7/BiRefNet](https://github.com/ZhengPeng7/BiRefNet)（MIT）—— 16:9 场景壁纸本地景人分离抠图
- [shino369/live2d-from-image](https://github.com/shino369/live2d-from-image)（MIT）
- [tsunehimatoi/psd2live](https://github.com/tsunehimatoi/psd2live)（主程序与 Cubism/PSD 导出器为 GPL-3.0；`runtime/` 与 `targets/web/` 为独立 MIT，`docs/` 演示页使用了其 MIT 网页运行时）
- [shinshin86/aituber-onair](https://github.com/shinshin86/aituber-onair)（MIT）
- [Misakago/langcore-live2d-studio](https://github.com/Misakago/langcore-live2d-studio)（AGPL-3.0，仅作外部可选出口文档引用，未包含其任何代码）

---

## 许可协议与第三方声明

- **本仓库原创部分**：本仓库原创的 Skill 指令、编排脚本、工作流模板与演示页封装代码采用 **[MITNC-1.0（`LicenseRef-MITNC-1.0`）](./LICENSE)** 协议：对除 Anthropic, PBC 及其关联方/模型以外的所有个人与组织授予等同 MIT 的宽松使用、修改、分发与商用权限。完整条款见 [`LICENSE`](./LICENSE)。
- **打包分发的第三方运行时（`docs/p2l.js`、`docs/p2l_runtime.wasm`）**：来自 [PSD2Live](https://github.com/tsunehimatoi/psd2live) 的 `targets/web/` 与 `runtime/` 模块，**仍受上游原始 MIT 协议约束**（`Copyright (c) 2026 PSD2Live contributors`），不受根目录 `MITNC-1.0` 覆盖。完整协议文本及内置 Rust 解压库声明见 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)。
- **第三方商标与格式免责**：本项目为独立开源工具，与 **Live2D Inc.** 及其他提及软件的权利方无任何关联、赞助或背书关系；本仓库及演示页**不包含、不分发任何 Live2D Cubism SDK 二进制文件、头文件或专有组件**。文中提及的 `Live2D`、`Cubism`、`.moc3`、`VTube Studio`、`Wallpaper Engine` 均为各自所有者的商标或格式名称，仅用于描述格式互操作性。若你导出、分发或商用 `.moc3` 文件或 AI 模型权重输出，须自行遵守 Live2D Inc. 及相关模型（如 CreativeML Open RAIL++-M）的适用许可协议。
