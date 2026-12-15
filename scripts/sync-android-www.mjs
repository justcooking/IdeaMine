import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');
const androidWwwDir = resolve(process.cwd(), 'android/app/src/main/assets/www');

if (!existsSync(distDir)) {
  console.error('Error: dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

rmSync(androidWwwDir, { recursive: true, force: true });
mkdirSync(androidWwwDir, { recursive: true });
cpSync(distDir, androidWwwDir, { recursive: true });

console.log(`Synced Vite bundle -> ${androidWwwDir}`);
