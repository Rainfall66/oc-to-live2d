#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, '..');

function printHelp() {
  console.log(`Usage:
  1) Single image + See-through PSD (recover native pixels -> rig -> validate):
     node scripts/build_oc.mjs --image <rgba.png> --psd <seethrough.psd> --name <model_name> --out <out_dir>

  2) Direct layered PSD (already native-resolution layered PSD -> rig -> validate):
     node scripts/build_oc.mjs --psd <layered.psd> --direct-psd --name <model_name> --out <out_dir>

  3) Registered PNG parts map (e.g. Nano Banana 3 parts.json -> register -> rig -> validate):
     node scripts/build_oc.mjs --parts-map <parts.json> --name <model_name> --out <out_dir>

Optional flags:
  --pipeline-dir <dir>       Path to live2d-from-image (or set LIVE2D_PIPELINE_DIR)
  --psd2live-dir <dir>       Path to PSD2Live installation (or set PSD2LIVE_DIR)
  --app-version <ver>        PSD2Live version string (default: PSD2LIVE_VERSION or 3.14.0)
  --post-rig <file>          Optional post_rig.json for custom physics/deformers
  --expressions <file>       Optional expressions.json
  --allow-deformer-renames   Allow known 64-byte deformer ID truncation warnings
  --dry-run                  Print planned commands without executing`);
}

function parseArgs(argv) {
  const opts = {
    directPsd: false,
    allowDeformerRenames: false,
    dryRun: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') {
      printHelp();
      process.exit(0);
    } else if (a === '--image' && argv[i + 1]) opts.image = argv[++i];
    else if (a === '--psd' && argv[i + 1]) opts.psd = argv[++i];
    else if (a === '--parts-map' && argv[i + 1]) opts.partsMap = argv[++i];
    else if (a === '--direct-psd') opts.directPsd = true;
    else if (a === '--name' && argv[i + 1]) opts.name = argv[++i];
    else if (a === '--out' && argv[i + 1]) opts.out = argv[++i];
    else if (a === '--pipeline-dir' && argv[i + 1]) opts.pipelineDir = argv[++i];
    else if (a === '--psd2live-dir' && argv[i + 1]) opts.psd2liveDir = argv[++i];
    else if (a === '--app-version' && argv[i + 1]) opts.appVersion = argv[++i];
    else if (a === '--post-rig' && argv[i + 1]) opts.postRig = argv[++i];
    else if (a === '--expressions' && argv[i + 1]) opts.expressions = argv[++i];
    else if (a === '--allow-deformer-renames') opts.allowDeformerRenames = true;
    else if (a === '--dry-run') opts.dryRun = true;
    else {
      console.error(`Unknown or incomplete argument: ${a}`);
      process.exit(2);
    }
  }
  return opts;
}

function loadLocalConfig() {
  const cfgPath = path.join(SKILL_ROOT, 'config.json');
  if (!fs.existsSync(cfgPath)) return {};
  return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
}

function isPlaceholder(val) {
  return !val || typeof val !== 'string' || val.trim() === '' || val.startsWith('/path/to/');
}

function quoteWinArg(arg) {
  if (!/[\s"&|<>^()]/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '\\"')}"`;
}

function runPnpm(pipelineDir, args, dryRun) {
  const pretty = `pnpm --dir "${pipelineDir}" ${args.map((a) => (a.includes(' ') ? `"${a}"` : a)).join(' ')}`;
  console.error(`> ${pretty}`);
  if (dryRun) return;

  const isWin = process.platform === 'win32';
  const res = isWin
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', `pnpm ${args.map(quoteWinArg).join(' ')}`], {
        cwd: pipelineDir,
        stdio: 'inherit',
        windowsHide: true,
      })
    : spawnSync('pnpm', args, {
        cwd: pipelineDir,
        stdio: 'inherit',
        windowsHide: true,
      });
  if (res.error) {
    console.error(`Failed to execute pnpm: ${res.error.message}`);
    process.exit(1);
  }
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

const opts = parseArgs(process.argv.slice(2));
const cfg = loadLocalConfig();

const pipelineDir = opts.pipelineDir || process.env.LIVE2D_PIPELINE_DIR || cfg.live2dPipelineDir;
const psd2liveDir = opts.psd2liveDir || process.env.PSD2LIVE_DIR || cfg.psd2liveDir;
const appVersion = opts.appVersion || process.env.PSD2LIVE_VERSION || cfg.psd2liveVersion || '3.14.0';

if (!opts.name || !opts.out) {
  console.error('Error: --name and --out are required.');
  printHelp();
  process.exit(2);
}

const modeRecover = Boolean(opts.image && opts.psd && !opts.directPsd);
const modeDirectPsd = Boolean(opts.psd && opts.directPsd);
const modePartsMap = Boolean(opts.partsMap);
const modeCount = [modeRecover, modeDirectPsd, modePartsMap].filter(Boolean).length;

if (modeCount !== 1) {
  console.error('Error: Specify exactly one input mode: (--image + --psd), (--psd --direct-psd), or (--parts-map).');
  printHelp();
  process.exit(2);
}

if (!opts.dryRun) {
  if (isPlaceholder(pipelineDir) || !fs.existsSync(path.join(path.resolve(pipelineDir), 'scripts', 'live2d_pipeline.py'))) {
    console.error('Error: live2d-from-image directory not found. Pass --pipeline-dir, set LIVE2D_PIPELINE_DIR, or create config.json.');
    process.exit(1);
  }
  if (isPlaceholder(psd2liveDir) || !fs.existsSync(path.resolve(psd2liveDir))) {
    console.error('Error: PSD2Live directory not found. Pass --psd2live-dir, set PSD2LIVE_DIR, or create config.json.');
    process.exit(1);
  }
}

const absPipeline = path.resolve(pipelineDir || '/path/to/live2d-from-image');
const absPsd2Live = path.resolve(psd2liveDir || '/path/to/PSD2Live');
const absOut = path.resolve(opts.out);
const prepDir = path.join(absOut, 'prepared');
const rigOutDir = path.join(absOut, 'rig');

if (!opts.dryRun) {
  fs.mkdirSync(absOut, { recursive: true });
}

let p2lInputArgs;
if (modeRecover) {
  const absImg = path.resolve(opts.image);
  const absPsd = path.resolve(opts.psd);
  runPnpm(absPipeline, ['l2d', 'recover-single', absImg, absPsd, '-o', prepDir, '--name', opts.name], opts.dryRun);
  p2lInputArgs = ['--layout', path.join(prepDir, 'layout.json')];
} else if (modePartsMap) {
  const absMap = path.resolve(opts.partsMap);
  runPnpm(absPipeline, ['rig', 'register', absMap, prepDir], opts.dryRun);
  p2lInputArgs = ['--layout', path.join(prepDir, 'layout.json')];
} else {
  const absPsd = path.resolve(opts.psd);
  p2lInputArgs = ['--psd', absPsd];
}

const runP2lArgs = [
  'l2d',
  'run-p2l',
  ...p2lInputArgs,
  '--out',
  rigOutDir,
  '--name',
  opts.name,
  '--p2l-dir',
  absPsd2Live,
  '--app-version',
  appVersion,
];

if (opts.postRig) runP2lArgs.push('--post-rig', path.resolve(opts.postRig));
if (opts.expressions) runP2lArgs.push('--expressions', path.resolve(opts.expressions));
if (opts.allowDeformerRenames) runP2lArgs.push('--allow-deformer-renames');

runPnpm(absPipeline, runP2lArgs, opts.dryRun);

const moc3Dir = path.join(rigOutDir, 'export_moc3');
runPnpm(absPipeline, ['l2d', 'validate-moc3', moc3Dir, '--json'], opts.dryRun);

const summary = {
  ok: true,
  dryRun: opts.dryRun,
  name: opts.name,
  outputs: {
    preparedDir: modeDirectPsd ? null : prepDir,
    rigDir: rigOutDir,
    moc3Dir,
    vtubeStudioDir: path.join(rigOutDir, 'export_vtube-studio'),
    webViewerDir: path.join(rigOutDir, 'export_web'),
    gifDir: path.join(rigOutDir, 'export_gif'),
    projectFile: path.join(rigOutDir, `${opts.name}.psd2live`),
    reportFile: path.join(rigOutDir, 'export_report.json'),
    poseSheets: [path.join(rigOutDir, 'poses_full.png'), path.join(rigOutDir, 'poses_face.png')],
  },
};

console.log(JSON.stringify(summary, null, 2));
