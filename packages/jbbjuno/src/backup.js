// `jbbjuno backup`: pull what you can of a Juno project onto your own disk, in one go.
//
// It downloads the Satellite's snapshot with the real CLI, then files a copy of the project's
// config and of who you are signed in as. It never restores, deletes or uploads anything.

import { join, resolve } from 'node:path';

const CONFIGS = ['juno.config.ts', 'juno.config.mjs', 'juno.config.js', 'juno.config.json'];
const TARGETS = ['satellite', 'mission-control', 'orbiter'];
const SHORT = { s: 'satellite', m: 'mission-control', o: 'orbiter' };

export const BACKUP_HELP = [
	'jbbjuno backup: put a copy of your Juno module on your own disk',
	'',
	'  jbbjuno backup [options]',
	'',
	'Options:',
	'  -t, --target <module>  satellite (default), mission-control or orbiter',
	'  --fresh                take a new snapshot first. This REPLACES the snapshot the module',
	'                         currently holds; the CLI asks before it does.',
	'  -m, --mode, -p, --profile   handed to juno as they are',
	'  -h, --help             this text',
	'',
	'What it does, in order:',
	'  1. (with --fresh) juno snapshot create',
	'  2. juno snapshot download   → .snapshots/ in this folder',
	'  3. copies juno.config.* and the output of juno whoami and juno status',
	'     → jbbjuno-backup/<date>/, with a note on how to put it back',
	'',
	'It only reads and downloads. Restoring is a separate, deliberate step:',
	'  jbbjuno snapshot upload --target <module> --dir .snapshots/<id>'
].join('\n');

const parse = (args) => {
	const options = { target: 'satellite', fresh: false, help: false, pass: [] };

	for (let i = 0; i < args.length; i++) {
		const arg = args[i];

		if (arg === '-t' || arg === '--target') {
			const value = args[++i];
			options.target = SHORT[value] ?? value;
		} else if (arg === '--fresh') {
			options.fresh = true;
		} else if (arg === '-h' || arg === '--help') {
			options.help = true;
		} else if (['-m', '--mode', '-p', '--profile'].includes(arg)) {
			options.pass.push(arg, args[++i] ?? '');
		} else {
			return { error: `I do not know the option ${arg}` };
		}
	}

	return TARGETS.includes(options.target)
		? { options }
		: { error: `--target must be one of: ${TARGETS.join(', ')}` };
};

// What is in .snapshots/ right now, with times, so a download that did nothing can be told
// from one that worked. The juno CLI exits 0 for some failures, so its exit code is not enough.
const snapshotFiles = (io) => {
	const dir = join(io.cwd, '.snapshots');

	return io.isDirectory(dir)
		? io.listFiles(dir).map((file) => `${file} ${io.mtimeMs(join(dir, file))}`)
		: [];
};

export const backup = async ({ args, io }) => {
	const { options, error } = parse(args);

	if (error !== undefined) {
		io.err(`${error}\n\n${BACKUP_HELP}`);
		return 1;
	}

	if (options.help) {
		io.out(BACKUP_HELP);
		return 0;
	}

	const { target, fresh, pass } = options;
	const flags = ['--target', target, ...pass];

	if (fresh) {
		io.out(`→ jbbjuno snapshot create ${flags.join(' ')}`);
		const created = await io.runJuno(['snapshot', 'create', ...flags]);

		if (created !== 0) {
			io.err('The new snapshot was not taken, so I stopped. Nothing was downloaded.');
			return created;
		}
	}

	const before = new Set(snapshotFiles(io));

	io.out(`→ jbbjuno snapshot download ${flags.join(' ')}`);
	const downloaded = await io.runJuno(['snapshot', 'download', ...flags]);
	const arrived = snapshotFiles(io).filter((file) => !before.has(file));

	if (downloaded !== 0 || arrived.length === 0) {
		io.err(
			[
				'',
				'Nothing new arrived in .snapshots/, so there is no backup from this run.',
				fresh
					? 'Check the message above from juno.'
					: 'If juno said there is no snapshot, take one first: jbbjuno backup --fresh'
			].join('\n')
		);
		return downloaded === 0 ? 1 : downloaded;
	}

	const when = io.now().toISOString();
	const folder = join('jbbjuno-backup', when.slice(0, 19).replace('T', '-').replaceAll(':', ''));
	const full = resolve(io.cwd, folder);
	const kept = [];

	for (const name of CONFIGS) {
		const text = io.readText(join(io.cwd, name));

		if (text !== null) {
			io.writeText(join(full, name), text);
			kept.push(name);
		}
	}

	for (const [name, command] of [
		['whoami.txt', ['whoami', ...pass]],
		['status.txt', ['status', ...pass]]
	]) {
		const { code, text } = await io.captureJuno(command);

		if (code === 0 && text.trim() !== '') {
			io.writeText(join(full, name), text);
			kept.push(name);
		}
	}

	io.writeText(
		join(full, 'README.md'),
		[
			'# jbbjuno backup',
			'',
			`Taken ${when.slice(0, 16).replace('T', ' ')} UTC, of the ${target}.`,
			'',
			'## What is where',
			'',
			'- `../../.snapshots/`: the snapshot itself, as downloaded by `juno snapshot download`. This is the data. Copy it somewhere safe; this note is not the backup.',
			...kept.map((name) => `- \`${name}\`: copied as it was at the time.`),
			'',
			'## Putting it back',
			'',
			'Restoring replaces what the module holds now, so it is not automatic:',
			'',
			'```bash',
			`jbbjuno snapshot upload --target ${target} --dir .snapshots/<id>`,
			`jbbjuno snapshot restore --target ${target}`,
			'```',
			'',
			'## What this does not cover',
			'',
			'- The keys that control the module. `whoami.txt` shows which access key was signed in, not the key itself. Keep your own copy of your identity.',
			'- Other modules. Run `jbbjuno backup --target mission-control` and `--target orbiter` for those.',
			''
		].join('\n')
	);

	io.out(
		[
			'',
			'Saved.',
			`  Snapshot: .snapshots/   (${arrived.length} file${arrived.length === 1 ? '' : 's'}: the data itself; copy it somewhere safe)`,
			`  Notes:    ${folder}/   (${['README.md', ...kept].join(', ')})`,
			'',
			'Not covered: your identity keys, and the other modules. See the README in that folder.'
		].join('\n')
	);

	return 0;
};
