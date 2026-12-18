// Builds www/ for the App Store / Play build: the game files as they are, plus
// native.js (the AdMob + RevenueCat bridge) loaded before the game starts.
import { build } from 'esbuild';
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const OUT = 'www';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const f of ['style.css', 'src', 'lib', 'fonts', 'assets', 'legal']) cpSync(f, `${OUT}/${f}`, { recursive: true });

await build({ entryPoints: ['native/bridge.js'], bundle: true, format: 'iife', target: 'safari15', minify: true, outfile: `${OUT}/native.js`, logLevel: 'warning' });

let html = readFileSync('index.html', 'utf8');
if (!html.includes('<script type="importmap">')) throw new Error('index.html: importmap not found');
html = html.replace('<script type="importmap">', '<script src="native.js"></script>\n<script type="importmap">');
writeFileSync(`${OUT}/index.html`, html);
console.log('www/ ready');
