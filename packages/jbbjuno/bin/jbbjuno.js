#!/usr/bin/env node

import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { main } from '../src/main.js';

const require = createRequire(import.meta.url);

// Find the real CLI that this package depends on and run it with the given words.
const findJuno = () => {
	try {
		const manifest = require.resolve('@junobuild/cli/package.json');
		const { bin } = JSON.parse(readFileSync(manifest, 'utf8'));
		return join(dirname(manifest), typeof bin === 'string' ? bin : bin.juno);
	} catch {
		return null;
	}
};

const runJuno = (args) => {
	const entry = findJuno();

	if (entry === null) {
		console.error(
			'The juno CLI that jbbjuno wraps is not installed next to it.\n' +
				'Installed from a clone? Run "npm install" inside packages/jbbjuno first.'
		);
		return Promise.resolve(1);
	}

	return new Promise((resolve) => {
		const child = spawn(process.execPath, [entry, ...args], { stdio: 'inherit' });
		child.on('exit', (code, signal) => resolve(signal === null ? (code ?? 0) : 1));
		child.on('error', (error) => {
			console.error(`Could not start juno: ${error.message}`);
			resolve(1);
		});
	});
};

const confirm = async (question, expected) => {
	const rl = createInterface({ input: process.stdin, output: process.stdout });

	try {
		const answer = await rl.question(question);
		const said = answer.trim().toLowerCase();
		return expected === 'y' ? said === 'y' || said === 'yes' : said === expected;
	} finally {
		rl.close();
	}
};

const io = {
	out: (text) => console.log(text),
	err: (text) => console.error(text),
	fetch: (...params) => fetch(...params),
	isTTY: process.stdin.isTTY === true && process.stdout.isTTY === true,
	confirm,
	runJuno
};

process.exitCode = await main({ argv: process.argv.slice(2), env: process.env, io });
