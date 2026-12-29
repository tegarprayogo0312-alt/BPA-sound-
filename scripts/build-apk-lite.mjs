import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');

function getDirSizeBytes(dirPath) {
  if (!fs.existsSync(dirPath)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      total += getDirSizeBytes(full);
    } else if (entry.isFile()) {
      total += fs.statSync(full).size;
    }
  }
  return total;
}

function formatMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

console.log('[build-apk-lite] Building production bundle...');
execSync('npm run build', { stdio: 'inherit' });

const beforeBytes = getDirSizeBytes(distDir);
console.log(`[build-apk-lite] dist/ size before slimming: ${formatMb(beforeBytes)}`);

// Remove heavy promo & raw reference assets from APK bundle only (never deletes from public/)
const stripTargets = [
  path.join(distDir, 'promo'),
  path.join(distDir, 'assets', 'aistudio'),
  path.join(distDir, 'uptodown-media.html'),
];

for (const target of stripTargets) {
  if (fs.existsSync(target)) {
    const size = target.endsWith('.html') ? fs.statSync(target).size : getDirSizeBytes(target);
    fs.rmSync(target, { recursive: true, force: true });
    console.log(`[build-apk-lite] Stripped ${path.relative(process.cwd(), target)} (${formatMb(size)})`);
  }
}

const afterBytes = getDirSizeBytes(distDir);
console.log(`[build-apk-lite] dist/ size ready for Capacitor APK: ${formatMb(afterBytes)}`);
console.log(`[build-apk-lite] Saved ${formatMb(Math.max(0, beforeBytes - afterBytes))} from APK bundle.`);
console.log('[build-apk-lite] Next step: npx cap sync android');
