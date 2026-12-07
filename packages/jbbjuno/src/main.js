// jbbjuno: the juno CLI with a new sticker.
//
//   1. A real juno command      → passed straight through.
//   2. A known cheeky phrase    → mapped to one real command, no AI.
//   3. Anything else            → a model suggests one real command, you approve it, then it runs.

import { askAI, pickProvider } from './ai.js';
import { backup } from './backup.js';
import { banner } from './banner.js';
import { PASSTHROUGH, isDangerous, rejectReason } from './commands.js';
import { convert } from './convert.js';
import { receipts } from './log.js';
import { near } from './near.js';
import { pulse } from './pulse.js';
import { OWN, findShortcut, shortcutsText } from './shortcuts.js';
import { walrus } from './walrus.js';

const USAGE = [
	'Three ways to use it:',
	'  jbbjuno <juno command>     the regular commands, passed straight to juno',
	'  jbbjuno <shortcut>         a few fixed phrases, see: jbbjuno shortcuts',
	'  jbbjuno <anything else>    ask in plain words; you approve before anything runs',
	'',
	'Extra, not part of juno:',
	'  jbbjuno walrus deploy      put a built static site on Walrus Sites (Sui)',
	'  jbbjuno near deploy        put a built static site on NEAR (web4)',
	'  jbbjuno convert            first-draft translation of Motoko to Sui Move or NEAR',
	'  jbbjuno pulse              is upstream Juno still answering?',
	'  jbbjuno backup             download a snapshot and file your config beside it',
	'  jbbjuno walrus status      when do your Walrus sites expire?',
	'  jbbjuno receipts           what you deployed from this folder, and when',
	''
].join('\n');

const intro = (io) => `${banner(io)}\n\n${USAGE}`;

const HOW_TO_PLUG_IN = [
	'To plug one in, do one of:',
	'  set ANTHROPIC_API_KEY',
	'  set OPENAI_API_KEY and JBBJUNO_MODEL',
	'  run Ollama locally with at least one model (JBBJUNO_MODEL picks which)',
	'',
	'These always work, no AI needed:'
].join('\n');

const POLITE = new Set(['pls', 'plz', 'please', 'ai', 'ask']);

const show = (args) => `jbbjuno ${args.join(' ')}`;

// jbbjuno's own commands. Everything else belongs to juno.
const run = async ({ args, env, io, confirmed = false }) => {
	const [first, ...rest] = args;

	switch (first) {
		case 'walrus':
			return await walrus({ args: rest, io, confirmed });
		case 'near':
			return await near({ args: rest, env, io });
		case 'convert':
			return await convert({ args: rest, env, io });
		case 'pulse':
			return await pulse({ args: rest, io });
		case 'backup':
			return await backup({ args: rest, io });
		case 'receipts':
			return await receipts({ io });
		default:
			return await io.runJuno(args);
	}
};

const askLayer = async ({ words, env, io }) => {
	const sentence = (POLITE.has(words[0]?.toLowerCase()) ? words.slice(1) : words).join(' ').trim();

	if (sentence === '') {
		io.out(intro(io));
		return 0;
	}

	const { provider, checked } = await pickProvider({ env, fetchFn: io.fetch });

	if (provider === null) {
		io.err(
			[
				'I do not know that one, and there is no AI plugged in to guess.',
				'',
				'What I checked:',
				...checked.map((line) => `  ${line}`),
				'',
				HOW_TO_PLUG_IN,
				shortcutsText(),
				'',
				'Or the full list: jbbjuno help'
			].join('\n')
		);
		return 1;
	}

	let answer;

	try {
		answer = await askAI({ sentence, provider, env, fetchFn: io.fetch });
	} catch (error) {
		io.err(`The AI did not come through (${error.message}). Nothing was run.`);
		return 1;
	}

	const { args, why, quip } = answer;

	if (args === null) {
		io.err(`No command fits that. ${why}\nNothing was run. Try: jbbjuno help`);
		return 1;
	}

	const problem = rejectReason(args);

	if (problem !== null) {
		io.err(`The AI suggested something I will not run (${problem}). Nothing was run.`);
		return 1;
	}

	if (quip !== '') {
		io.out(quip);
	}

	io.out(`\nI would run:  ${show(args)}`);

	if (why !== '') {
		io.out(`Because:      ${why}`);
	}

	if (!io.isTTY) {
		io.out('\nNot running it: there is nobody here to say yes. Run that command yourself.');
		return 0;
	}

	const dangerous = isDangerous(args);
	const approved = dangerous
		? await io.confirm('\nThis one changes or removes things. Type "yes" to run it: ', 'yes')
		: await io.confirm('\nRun it? [y/N] ', 'y');

	if (!approved) {
		io.out('Okay. Nothing was run.');
		return 0;
	}

	return await run({ args, env, io, confirmed: true });
};

export const main = async ({ argv, env, io }) => {
	const [first] = argv;

	if (first === undefined) {
		io.out(intro(io));
		return await io.runJuno(['help']);
	}

	if (first === 'shortcuts') {
		io.out(`Fixed phrases. No AI involved.\n\n${shortcutsText()}`);
		return 0;
	}

	// Whole-phrase shortcuts win first, so "open sesame" is not mistaken for "juno open".
	const shortcut = findShortcut(argv);

	if (shortcut !== null) {
		io.out(`→ ${show(shortcut)}`);
		return await run({ args: shortcut, env, io });
	}

	if (OWN.has(first)) {
		return await run({ args: argv, env, io });
	}

	// Real commands and bare flags go to juno untouched.
	if (PASSTHROUGH.has(first) || first.startsWith('-')) {
		if (first === 'help' || first === '--help' || first === '-h') {
			io.out(intro(io));
		}

		return await io.runJuno(argv);
	}

	return await askLayer({ words: argv, env, io });
};
