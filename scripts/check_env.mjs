#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const args = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--pipeline-dir' && argv[i + 1]) args.pipelineDir = argv[++i];
    else if (a === '--psd2live-dir' && argv[i + 1]) args.psd2liveDir = argv[++i];
    else if (a === '--comfyui-dir' && argv[i + 1]) args.comfyuiDir = argv[++i];
    else if (a === '-h' || a === '--help') {
      console.log(`Usage: node scripts/check_env.mjs [--json] [--pipeline-dir DIR] [--psd2live-dir DIR] [--comfyui-dir DIR]

Checks runtime prerequisites and optional local tool paths without hardcoding machine paths.
Resolution order: CLI flags > environment variables > local config.json.`);
      process.exit(0);
    }
  }
  return args;
}

function loadLocalConfig() {
  const cfgPath = path.join(SKILL_ROOT, 'config.json');
  if (!fs.existsSync(cfgPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  } catch (err) {
    return { _error: `Failed to parse config.json: ${err.message}` };
  }
}

function isPlaceholder(val) {
  return !val || typeof val !== 'string' || val.trim() === '' || val.startsWith('/path/to/');
}

function runVersion(cmd, versionArgs = ['--version']) {
  const isWin = process.platform === 'win32';
  let res = spawnSync(cmd, versionArgs, {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 8000,
  });
  if (isWin && (res.error || res.status !== 0)) {
    res = spawnSync('cmd.exe', ['/d', '/s', '/c', [cmd, ...versionArgs].join(' ')], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 8000,
    });
  }
  if (res.error || res.status !== 0) {
    return { found: false, version: null };
  }
  const line = `${res.stdout || ''}\n${res.stderr || ''}`
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find(Boolean);
  return { found: true, version: line || 'unknown' };
}

function parseSemver(str) {
  if (!str) return null;
  const m = str.match(/(\d+)\.(\d+)\.(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function gteSemver(verStr, minTuple) {
  const v = parseSemver(verStr);
  if (!v) return false;
  for (let i = 0; i < 3; i++) {
    if (v[i] > minTuple[i]) return true;
    if (v[i] < minTuple[i]) return false;
  }
  return true;
}

function probeGpu() {
  const res = spawnSync(
    'nvidia-smi',
    ['--query-gpu=name,memory.total,memory.free', '--format=csv,noheader'],
    { encoding: 'utf8', windowsHide: true, timeout: 6000 },
  );
  if (res.error || res.status !== 0) {
    return { cudaAvailable: false, gpus: [] };
  }
  const gpus = (res.stdout || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, total, free] = line.split(',').map((s) => s.trim());
      return { name, memoryTotal: total, memoryFree: free };
    });
  return { cudaAvailable: gpus.length > 0, gpus };
}

function probePsd2Live(dir) {
  if (isPlaceholder(dir)) return { configured: false, valid: false, path: null };
  const abs = path.resolve(dir);
  if (!fs.existsSync(abs)) return { configured: true, valid: false, path: abs, reason: 'Directory does not exist' };

  const javaCandidates = [
    path.join(abs, 'runtime', 'bin', 'java.exe'),
    path.join(abs, 'runtime', 'bin', 'java'),
    path.join(abs, 'Contents', 'runtime', 'Contents', 'Home', 'bin', 'java'),
    path.join(abs, 'runtime', 'Contents', 'Home', 'bin', 'java'),
  ];
  const proxyCandidates = [
    path.join(abs, 'mcp_proxy.py'),
    path.join(abs, 'app', 'resources', 'mcp_proxy.py'),
    path.join(abs, 'tools', 'mcp_proxy.py'),
    path.join(abs, 'Contents', 'app', 'resources', 'mcp_proxy.py'),
  ];
  const java = javaCandidates.find((p) => fs.existsSync(p)) || null;
  const mcpProxy = proxyCandidates.find((p) => fs.existsSync(p)) || null;
  return {
    configured: true,
    valid: Boolean(java && mcpProxy),
    path: abs,
    javaFound: Boolean(java),
    mcpProxyFound: Boolean(mcpProxy),
  };
}

function probePipeline(dir) {
  if (isPlaceholder(dir)) return { configured: false, valid: false, path: null };
  const abs = path.resolve(dir);
  const script = path.join(abs, 'scripts', 'live2d_pipeline.py');
  const pkg = path.join(abs, 'package.json');
  return {
    configured: true,
    valid: fs.existsSync(script) && fs.existsSync(pkg),
    path: abs,
  };
}

function probeComfyUI(dir) {
  if (isPlaceholder(dir)) return { configured: false, valid: false, seeThroughInstalled: false, path: null };
  const abs = path.resolve(dir);
  const candidates = [abs, path.join(abs, 'ComfyUI')];
  const comfyRoot = candidates.find((c) => fs.existsSync(path.join(c, 'custom_nodes'))) || null;
  const seeThrough = comfyRoot
    ? fs.existsSync(path.join(comfyRoot, 'custom_nodes', 'ComfyUI-See-through', 'nodes.py'))
    : false;
  return {
    configured: true,
    valid: Boolean(comfyRoot),
    seeThroughInstalled: seeThrough,
    path: comfyRoot || abs,
  };
}

const args = parseArgs(process.argv.slice(2));
const cfg = loadLocalConfig();

const pipelineDir = args.pipelineDir || process.env.LIVE2D_PIPELINE_DIR || cfg.live2dPipelineDir;
const psd2liveDir = args.psd2liveDir || process.env.PSD2LIVE_DIR || cfg.psd2liveDir;
const psd2liveVersion = process.env.PSD2LIVE_VERSION || cfg.psd2liveVersion || '3.14.0';
const comfyuiDir = args.comfyuiDir || process.env.COMFYUI_DIR || cfg.comfyuiDir;

const nodeInfo = runVersion('node');
const pnpmInfo = runVersion('pnpm');
const uvInfo = runVersion('uv');
const gitInfo = runVersion('git');

const report = {
  platform: { os: process.platform, arch: os.arch() },
  gpu: probeGpu(),
  runtimes: {
    node: { ...nodeInfo, ok: nodeInfo.found && gteSemver(nodeInfo.version, [24, 0, 0]), min: '24.0.0' },
    pnpm: { ...pnpmInfo, ok: pnpmInfo.found && gteSemver(pnpmInfo.version, [12, 14, 0]), min: '12.14.0' },
    uv: { ...uvInfo, ok: uvInfo.found && gteSemver(uvInfo.version, [0, 9, 17]), min: '0.9.17' },
    git: { ...gitInfo, ok: gitInfo.found },
  },
  tools: {
    live2dPipeline: probePipeline(pipelineDir),
    psd2live: { ...probePsd2Live(psd2liveDir), version: psd2liveVersion },
    comfyui: probeComfyUI(comfyuiDir),
  },
};

report.readyForRigging =
  report.runtimes.node.ok &&
  report.runtimes.pnpm.ok &&
  report.runtimes.uv.ok &&
  report.tools.live2dPipeline.valid &&
  report.tools.psd2live.valid;

report.readyForLocalSeeThrough =
  report.gpu.cudaAvailable && report.tools.comfyui.valid && report.tools.comfyui.seeThroughInstalled;

if (args.json) {
  console.log(JSON.stringify(report, null, 2));
} else {
  const mark = (ok) => (ok ? 'OK  ' : 'MISS');
  console.log(`Platform : ${report.platform.os} (${report.platform.arch})`);
  console.log(
    `GPU/CUDA : ${report.gpu.cudaAvailable ? report.gpu.gpus.map((g) => `${g.name} (${g.memoryTotal}, free ${g.memoryFree})`).join('; ') : 'Not detected (cloud or manual PSD routes still work)'}`,
  );
  console.log('');
  console.log('Runtimes:');
  console.log(`  [${mark(report.runtimes.node.ok)}] node   : ${report.runtimes.node.version || 'not found'} (min ${report.runtimes.node.min})`);
  console.log(`  [${mark(report.runtimes.pnpm.ok)}] pnpm   : ${report.runtimes.pnpm.version || 'not found'} (min ${report.runtimes.pnpm.min})`);
  console.log(`  [${mark(report.runtimes.uv.ok)}] uv     : ${report.runtimes.uv.version || 'not found'} (min ${report.runtimes.uv.min})`);
  console.log(`  [${mark(report.runtimes.git.ok)}] git    : ${report.runtimes.git.version || 'not found'}`);
  console.log('');
  console.log('External Tools (set env vars or copy config.example.json -> config.json):');
  console.log(`  [${mark(report.tools.live2dPipeline.valid)}] live2d-from-image : ${report.tools.live2dPipeline.path || 'not configured (LIVE2D_PIPELINE_DIR)'}`);
  console.log(`  [${mark(report.tools.psd2live.valid)}] PSD2Live          : ${report.tools.psd2live.path || 'not configured (PSD2LIVE_DIR)'}`);
  console.log(`  [${mark(report.tools.comfyui.seeThroughInstalled)}] ComfyUI-See-through: ${report.tools.comfyui.path || 'not configured (COMFYUI_DIR, optional)'}`);
  console.log('');
  console.log(`Ready for rigging/export (.moc3) : ${report.readyForRigging ? 'YES' : 'NO'}`);
  console.log(`Ready for local See-through split: ${report.readyForLocalSeeThrough ? 'YES' : 'NO (optional)'}`);
}
