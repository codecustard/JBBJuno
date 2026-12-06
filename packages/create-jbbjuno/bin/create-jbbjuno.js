#!/usr/bin/env node

// `npm create jbbjuno` → runs upstream's create-juno with whatever you typed after it.

import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);

const manifest = require.resolve('create-juno/package.json');
const { bin } = JSON.parse(readFileSync(manifest, 'utf8'));
const entry = join(dirname(manifest), typeof bin === 'string' ? bin : bin['create-juno']);

console.log('jbbjuno · same engine, new sticker · $0.00\n');

const child = spawn(process.execPath, [entry, ...process.argv.slice(2)], { stdio: 'inherit' });

child.on('exit', (code, signal) => {
	process.exitCode = signal === null ? (code ?? 0) : 1;
});

child.on('error', (error) => {
	console.error(`Could not start create-juno: ${error.message}`);
	process.exitCode = 1;
});
