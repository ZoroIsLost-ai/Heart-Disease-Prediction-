import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const source = resolve(root, '..', 'heart.csv');
const destDir = resolve(root, 'public', 'data');
const destination = resolve(destDir, 'heart.csv');

await mkdir(destDir, { recursive: true });
await copyFile(source, destination);
console.log('Synced ../heart.csv -> public/data/heart.csv');
