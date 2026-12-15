#!/usr/bin/env node
/**
 * Civil Zones — post-build static asset step.
 *
 * The game references Media/ files at runtime via relative URLs
 * (see src/ui/controller.ts: RESIDENTIAL_MEDIA etc.), so they must be
 * served from dist/Media/ in production. Vite's publicDir is disabled
 * because these files do not live under public/; this script copies them
 * after `vite build` instead. It also installs the Cloudflare Pages
 * `_headers` file (caching rules) into the output directory.
 *
 * Cross-platform (pure Node fs), no dependencies.
 */
import { cpSync, copyFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(import.meta.url), '..', '..');
const dist = join(root, 'dist');

function fail(msg) {
  console.error(`[copy-assets] ${msg}`);
  process.exit(1);
}

function dirSize(dir) {
  let bytes = 0;
  let files = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = dirSize(p);
      bytes += sub.bytes;
      files += sub.files;
    } else {
      bytes += statSync(p).size;
      files += 1;
    }
  }
  return { bytes, files };
}

function fmt(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

if (!existsSync(dist)) fail('dist/ not found — run `vite build` first.');

// 1. Media/ -> dist/Media/ (building preview images & videos)
const mediaSrc = join(root, 'Media');
if (!existsSync(mediaSrc)) fail('Media/ not found in repository root.');
cpSync(mediaSrc, join(dist, 'Media'), { recursive: true });
const media = dirSize(join(dist, 'Media'));
console.log(`[copy-assets] Media/ -> dist/Media/ (${media.files} files, ${fmt(media.bytes)})`);

// 2. deploy/_headers -> dist/_headers (Cloudflare Pages caching rules)
const headersSrc = join(root, 'deploy', '_headers');
if (existsSync(headersSrc)) {
  copyFileSync(headersSrc, join(dist, '_headers'));
  console.log('[copy-assets] deploy/_headers -> dist/_headers');
} else {
  console.warn('[copy-assets] deploy/_headers missing — skipping (no custom caching rules).');
}

console.log('[copy-assets] done.');
