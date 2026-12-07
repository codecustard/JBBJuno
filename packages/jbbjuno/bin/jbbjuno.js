#!/usr/bin/env node

import { spawn, spawnSync } from 'node:child_process';
import {
	appendFileSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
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

// Runs juno and keeps what it printed, for filing. Only for commands that ask no questions.
const captureJuno = (args) => {
	const entry = findJuno();

	if (entry === null) {
		return Promise.resolve({ code: 1, text: '' });
	}

	return new Promise((done) => {
		const child = spawn(process.execPath, [entry, ...args], {
			stdio: ['ignore', 'pipe', 'inherit'],
			env: { ...process.env, NO_COLOR: '1' }
		});
		let text = '';
		child.stdout.on('data', (chunk) => (text += chunk));
		child.on('exit', (code) =>
			// eslint-disable-next-line no-control-regex
			done({ code: code ?? 1, text: text.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '') })
		);
		child.on('error', () => done({ code: 1, text: '' }));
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

const stat = (path) => {
	try {
		return statSync(path);
	} catch {
		return null;
	}
};

const readText = (path) => {
	try {
		return readFileSync(path, 'utf8');
	} catch {
		return null;
	}
};

// Every file under a folder, as paths relative to it. Skips dependency and hidden folders.
const listFiles = (root) =>
	readdirSync(root, { recursive: true, withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => join(entry.parentPath ?? entry.path, entry.name).slice(root.length + 1))
		.filter(
			(path) => !path.split(/[\\/]/).some((part) => part.startsWith('.') || part === 'node_modules')
		);

// Creates the file and its folders. Refuses to replace an existing file.
const writeText = (path, text) => {
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, text, { flag: 'wx' });
};

const hasBinary = (name) =>
	spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], { stdio: 'ignore' })
		.status === 0;

const runBinary = (name, args) =>
	new Promise((done) => {
		const child = spawn(name, args, { stdio: 'inherit' });
		child.on('exit', (code, signal) => done(signal === null ? (code ?? 0) : 1));
		child.on('error', (error) => {
			console.error(`Could not start ${name}: ${error.message}`);
			done(1);
		});
	});

// Can this terminal draw the block-letter banner, and does it want colour?
const stdoutTTY = process.stdout.isTTY === true;
const utf8 = /utf-?8/i.test(process.env.LC_ALL || process.env.LC_CTYPE || process.env.LANG || '');
const modernWindows = Boolean(process.env.WT_SESSION) || process.env.TERM_PROGRAM === 'vscode';

const io = {
	columns: process.stdout.columns ?? 0,
	unicode:
		stdoutTTY &&
		process.env.TERM !== 'dumb' &&
		(process.platform === 'win32' ? modernWindows : utf8),
	color: stdoutTTY && !('NO_COLOR' in process.env),
	out: (text) => console.log(text),
	err: (text) => console.error(text),
	fetch: (...params) => fetch(...params),
	isTTY: process.stdin.isTTY === true && process.stdout.isTTY === true,
	confirm,
	runJuno,
	cwd: process.cwd(),
	home: homedir(),
	readText,
	isFile: (path) => stat(path)?.isFile() === true,
	isDirectory: (path) => stat(path)?.isDirectory() === true,
	hasBinary,
	runBinary,
	listFiles,
	writeText,
	appendText: (path, text) => {
		mkdirSync(dirname(path), { recursive: true });
		appendFileSync(path, text);
	},
	captureJuno,
	mtimeMs: (path) => stat(path)?.mtimeMs ?? 0,
	now: () => new Date()
};

process.exitCode = await main({ argv: process.argv.slice(2), env: process.env, io });
