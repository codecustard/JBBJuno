import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WORDMARK_WIDTH, banner } from '../src/banner.js';
import { isDangerous, rejectReason } from '../src/commands.js';
import { parseAnswer } from '../src/convert.js';
import { main } from '../src/main.js';
import { CHECKS } from '../src/pulse.js';

// A fake terminal: records what was printed and what would have been run.
const fakeIo = ({ answer = null, said = true, isTTY = true, files: given = {} } = {}) => {
	const files = { ...given };
	const io = {
		printed: [],
		ran: [],
		asked: [],
		sent: [],
		isTTY,
		out: (text) => io.printed.push(text),
		err: (text) => io.printed.push(text),
		runJuno: async (args) => {
			io.ran.push(args);
			return 0;
		},
		// A pretend disk and a pretend site-builder.
		cwd: '/proj',
		home: '/home/me',
		files,
		binaries: ['site-builder', 'npx'],
		built: [],
		readText: (path) => io.files[path] ?? null,
		isFile: (path) => path in io.files,
		isDirectory: (path) => Object.keys(io.files).some((file) => file.startsWith(`${path}/`)),
		listFiles: (root) =>
			Object.keys(io.files)
				.filter((file) => file.startsWith(`${root}/`))
				.map((file) => file.slice(root.length + 1)),
		mtimeMs: (path) => io.mtimes?.[path] ?? 0,
		clock: '2026-12-07T10:00:00.000Z',
		now: () => new Date(io.clock),
		appendText: (path, text) => {
			io.files[path] = (io.files[path] ?? '') + text;
		},
		captured: [],
		captureJuno: async (args) => {
			io.captured.push(args);
			return { code: 0, text: `output of ${args[0]}\n` };
		},
		written: {},
		writeText: (path, text) => {
			io.written[path] = text;
		},
		hasBinary: (name) => io.binaries.includes(name),
		runBinary: async (name, args) => {
			io.built.push([name, ...args]);
			return 0;
		},
		confirm: async (question, expected) => {
			io.asked.push(expected);
			return said;
		},
		fetch: async (url, options) => {
			io.sent.push({ url, body: options?.body });

			if (answer === null) {
				throw new Error('no network in tests');
			}

			return {
				ok: true,
				json: async () => ({ content: [{ type: 'text', text: JSON.stringify(answer) }] })
			};
		}
	};

	return io;
};

const withKey = { ANTHROPIC_API_KEY: 'test-key', ANTHROPIC_BASE_URL: 'http://fake.test' };

test('real commands pass straight through', async () => {
	const io = fakeIo();
	await main({ argv: ['hosting', 'deploy', '--mode', 'staging'], env: {}, io });
	assert.deepEqual(io.ran, [['hosting', 'deploy', '--mode', 'staging']]);
	assert.equal(io.sent.length, 0);
});

test('bare flags pass straight through', async () => {
	const io = fakeIo();
	await main({ argv: ['--headless'], env: {}, io });
	assert.deepEqual(io.ran, [['--headless']]);
});

test('shortcuts map to one real command without any AI', async () => {
	const io = fakeIo();
	await main({ argv: ['make', 'werk'], env: withKey, io });
	await main({ argv: ['Ship', 'it!'], env: withKey, io });
	await main({ argv: ['wat'], env: withKey, io });
	assert.deepEqual(io.ran, [['emulator', 'start'], ['hosting', 'deploy'], ['status']]);
	assert.equal(io.sent.length, 0);
});

test('"open sesame" is a shortcut, "open -c" is still the real command', async () => {
	const io = fakeIo();
	await main({ argv: ['open', 'sesame'], env: {}, io });
	await main({ argv: ['open', '-c'], env: {}, io });
	assert.deepEqual(io.ran, [['open'], ['open', '-c']]);
});

test('unknown words with no AI plugged in run nothing and list the shortcuts', async () => {
	const io = fakeIo();
	const code = await main({ argv: ['do', 'the', 'thing'], env: { JBBJUNO_AI: 'off' }, io });
	assert.equal(code, 1);
	assert.deepEqual(io.ran, []);
	assert.match(io.printed.join('\n'), /make werk/);
});

test('with no AI it says what it checked', async () => {
	const down = fakeIo();
	await main({ argv: ['do', 'it'], env: {}, io: down });
	assert.match(down.printed.join('\n'), /Ollama did not answer at http:\/\/127\.0\.0\.1:11434/);

	const empty = fakeIo();
	empty.fetch = async () => ({ ok: true, json: async () => ({ models: [] }) });
	await main({ argv: ['do', 'it'], env: {}, io: empty });
	assert.match(empty.printed.join('\n'), /has no models/);
	assert.deepEqual(empty.ran, []);

	const noModel = fakeIo();
	await main({ argv: ['do', 'it'], env: { OPENAI_API_KEY: 'k' }, io: noModel });
	assert.match(noModel.printed.join('\n'), /JBBJUNO_MODEL is not/);
});

test('a local Ollama model is picked up without any key', async () => {
	const io = fakeIo();
	io.fetch = async (url) => ({
		ok: true,
		json: async () =>
			url.endsWith('/api/tags')
				? { models: [{ name: 'local:latest' }] }
				: { message: { content: '{"args":["status"],"why":"w","quip":"q"}' } }
	});
	await main({ argv: ['how', 'is', 'it'], env: {}, io });
	assert.deepEqual(io.ran, [['status']]);
});

test('the AI suggestion is shown and runs only after a yes', async () => {
	const answer = { args: ['status'], why: 'You asked how things are.', quip: 'Checking vitals.' };

	const yes = fakeIo({ answer, said: true });
	await main({ argv: ['pls', 'how', 'is', 'my', 'stuff'], env: withKey, io: yes });
	assert.deepEqual(yes.ran, [['status']]);
	assert.deepEqual(yes.asked, ['y']);
	assert.match(yes.printed.join('\n'), /I would run: {2}jbbjuno status/);

	const no = fakeIo({ answer, said: false });
	await main({ argv: ['how', 'is', 'my', 'stuff'], env: withKey, io: no });
	assert.deepEqual(no.ran, []);
});

test('only the sentence and the command list are sent to the model', async () => {
	const io = fakeIo({ answer: { args: ['status'], why: '', quip: '' } });
	await main({ argv: ['pls', 'how', 'is', 'it'], env: { ...withKey, SECRET: 'hunter2' }, io });
	assert.equal(io.sent.length, 1);
	assert.equal(io.sent[0].url, 'http://fake.test/v1/messages');
	assert.match(io.sent[0].body, /Request: how is it/);
	assert.doesNotMatch(io.sent[0].body, /hunter2|test-key/);
});

test('risky suggestions need the word "yes"', async () => {
	const io = fakeIo({ answer: { args: ['hosting', 'clear'], why: 'x', quip: '' } });
	await main({ argv: ['wipe', 'my', 'site'], env: withKey, io });
	assert.deepEqual(io.asked, ['yes']);
});

test('with nobody at the keyboard the suggestion is printed, never run', async () => {
	const io = fakeIo({ answer: { args: ['hosting', 'deploy'], why: 'x', quip: '' }, isTTY: false });
	const code = await main({ argv: ['put', 'it', 'online'], env: withKey, io });
	assert.equal(code, 0);
	assert.deepEqual(io.ran, []);
	assert.deepEqual(io.asked, []);
});

test('suggestions outside the allowlist are refused', async () => {
	for (const args of [
		['run', '--src', 'evil.js'],
		['rm', '-rf', '/'],
		['hosting'],
		['hosting', 'deploy', '--container-url', 'http://evil.test'],
		['hosting', 'deploy', '&&', 'curl', 'evil.test'],
		['snapshot', 'restore', '--target', 'everything'],
		'hosting deploy'
	]) {
		const io = fakeIo({ answer: { args, why: 'x', quip: '' } });
		const code = await main({ argv: ['do', 'something'], env: withKey, io });
		assert.equal(code, 1, JSON.stringify(args));
		assert.deepEqual(io.ran, [], JSON.stringify(args));
		assert.deepEqual(io.asked, [], JSON.stringify(args));
	}
});

test('a model that finds nothing, or answers garbage, runs nothing', async () => {
	const nothing = fakeIo({ answer: { args: null, why: 'That is about lunch.' } });
	assert.equal(await main({ argv: ['order', 'pizza'], env: withKey, io: nothing }), 1);
	assert.deepEqual(nothing.ran, []);

	const garbage = fakeIo({ answer: 'sure thing boss' });
	assert.equal(await main({ argv: ['order', 'pizza'], env: withKey, io: garbage }), 1);
	assert.deepEqual(garbage.ran, []);
});

test('the allowlist accepts normal commands and flags', () => {
	assert.equal(rejectReason(['emulator', 'start']), null);
	assert.equal(rejectReason(['status']), null);
	assert.equal(rejectReason(['hosting', 'deploy', '--mode', 'staging']), null);
	assert.equal(rejectReason(['snapshot', 'create', '-t', 's']), null);
	assert.equal(rejectReason(['upgrade', '-t', 'satellite', '--no-snapshot']), null);
});

test('the risky list covers deploys, deletes, restores and resets', () => {
	assert.equal(isDangerous(['hosting', 'deploy']), true);
	assert.equal(isDangerous(['snapshot', 'delete']), true);
	assert.equal(isDangerous(['snapshot', 'restore']), true);
	assert.equal(isDangerous(['upgrade', '--reset']), true);
	assert.equal(isDangerous(['stop']), true);
	assert.equal(isDangerous(['status']), false);
	assert.equal(isDangerous(['emulator', 'start']), false);
	assert.equal(isDangerous(['snapshot', 'list']), false);
});

const site = { '/proj/dist/index.html': '<h1>hi</h1>' };

test('walrus deploy defaults to testnet, one epoch, and asks first', async () => {
	const io = fakeIo({ files: site });
	const code = await main({ argv: ['walrus', 'deploy'], env: {}, io });
	assert.equal(code, 0);
	assert.deepEqual(io.asked, ['y']);
	assert.deepEqual(io.built, [
		['site-builder', '--context=testnet', 'deploy', '--epochs', '1', 'dist']
	]);
	assert.deepEqual(io.ran, []);
	assert.match(io.printed.join('\n'), /about 1 day/);
});

test('walrus deploy on mainnet needs the word "yes" and says real tokens', async () => {
	const io = fakeIo({ files: site });
	await main({ argv: ['walrus', 'deploy', '-n', 'mainnet', '--epochs=2', './dist'], env: {}, io });
	assert.deepEqual(io.asked, ['yes']);
	assert.deepEqual(io.built, [
		['site-builder', '--context=mainnet', 'deploy', '--epochs', '2', './dist']
	]);
	assert.match(io.printed.join('\n'), /Real tokens/);
	assert.match(io.printed.join('\n'), /about 28 days/);
	assert.match(io.printed.join('\n'), /SuiNS/);
});

test('walrus deploy does nothing when the answer is no', async () => {
	const io = fakeIo({ files: site, said: false });
	await main({ argv: ['walrus', 'deploy'], env: {}, io });
	assert.deepEqual(io.built, []);
});

test('walrus deploy with nobody at the keyboard needs --yes', async () => {
	const quiet = fakeIo({ files: site, isTTY: false });
	assert.equal(await main({ argv: ['walrus', 'deploy'], env: {}, io: quiet }), 1);
	assert.deepEqual(quiet.built, []);

	const ci = fakeIo({ files: site, isTTY: false });
	assert.equal(await main({ argv: ['walrus', 'deploy', '--yes'], env: {}, io: ci }), 0);
	assert.equal(ci.built.length, 1);
	assert.deepEqual(ci.asked, []);
});

test('walrus deploy uses the folder from juno.config, and spots an existing site', async () => {
	const io = fakeIo({
		files: {
			'/proj/juno.config.ts':
				"export default defineConfig({ satellite: { id: 'x', source: 'www' } });",
			'/proj/www/index.html': 'x',
			'/proj/www/ws-resources.json': '{ "object_id": "0xabc123" }',
			'/proj/dist/index.html': 'x'
		}
	});
	await main({ argv: ['walrus', 'deploy', '-y'], env: {}, io });
	assert.equal(io.built[0].at(-1), 'www');
	assert.match(io.printed.join('\n'), /update 0xabc123/);
});

test('walrus deploy refuses bad input before running anything', async () => {
	for (const argv of [
		['walrus', 'deploy', '--network', 'devnet'],
		['walrus', 'deploy', '--epochs', '0'],
		['walrus', 'deploy', '--epochs', '54'],
		['walrus', 'deploy', '--epochs', 'forever'],
		['walrus', 'deploy', '--object-id', 'nope'],
		['walrus', 'deploy', 'a', 'b'],
		['walrus', 'deploy', './missing']
	]) {
		const io = fakeIo({ files: site });
		assert.equal(await main({ argv, env: {}, io }), 1, argv.join(' '));
		assert.deepEqual(io.built, [], argv.join(' '));
	}
});

test('walrus deploy explains what to do with no built site or no site-builder', async () => {
	const empty = fakeIo();
	assert.equal(await main({ argv: ['walrus', 'deploy'], env: {}, io: empty }), 1);
	assert.match(empty.printed.join('\n'), /could not find a built site/);

	const bare = fakeIo({ files: site });
	bare.binaries = [];
	assert.equal(await main({ argv: ['walrus', 'deploy'], env: {}, io: bare }), 1);
	assert.match(bare.printed.join('\n'), /suiup install site-builder/);
});

test('other walrus commands and extra options go to site-builder', async () => {
	const io = fakeIo({ files: site });
	await main({ argv: ['walrus', 'sitemap', '--id', '0x1'], env: {}, io });
	await main({
		argv: ['walrus', 'deploy', '-y', '--list-directory', '--object-id', '0xAb'],
		env: {},
		io
	});
	assert.deepEqual(io.built[0], ['site-builder', 'sitemap', '--id', '0x1']);
	assert.deepEqual(io.built[1], [
		'site-builder',
		'--context=testnet',
		'deploy',
		'--epochs',
		'1',
		'--object-id',
		'0xAb',
		'--list-directory',
		'dist'
	]);
});

test('"feed the walrus" is a shortcut and still asks', async () => {
	const io = fakeIo({ files: site });
	await main({ argv: ['feed', 'the', 'walrus'], env: {}, io });
	assert.deepEqual(io.asked, ['y']);
	assert.equal(io.built.length, 1);
});

test('the AI may suggest a plain walrus deploy, asked once, never with options', async () => {
	const ok = fakeIo({ files: site, answer: { args: ['walrus', 'deploy'], why: 'w', quip: '' } });
	await main({ argv: ['put', 'it', 'on', 'walrus'], env: withKey, io: ok });
	assert.deepEqual(ok.asked, ['yes']);
	assert.deepEqual(ok.built, [
		['site-builder', '--context=testnet', 'deploy', '--epochs', '1', 'dist']
	]);

	const sneaky = fakeIo({
		files: site,
		answer: { args: ['walrus', 'deploy', '--mode', 'production'], why: 'w', quip: '' }
	});
	assert.equal(await main({ argv: ['put', 'it', 'on', 'walrus'], env: withKey, io: sneaky }), 1);
	assert.deepEqual(sneaky.built, []);

	assert.notEqual(rejectReason(['walrus', 'destroy']), null);
});

const nearSite = {
	'/proj/dist/index.html': '<h1>hi</h1>',
	'/home/me/.near-credentials/testnet/me.testnet.json': '{}',
	'/home/me/.near-credentials/mainnet/me.near.json': '{}'
};
const web4 = ['npx', '-y', 'web4-deploy@0.8.0'];

test('near deploy works out the network and leaves the cost question to the tool', async () => {
	const io = fakeIo({ files: nearSite });
	const code = await main({ argv: ['near', 'deploy', '-a', 'me.testnet'], env: {}, io });
	assert.equal(code, 0);
	assert.deepEqual(io.built, [[...web4, 'dist', 'me.testnet', '--network', 'testnet']]);
	assert.deepEqual(io.asked, []);
	assert.match(io.printed.join('\n'), /https:\/\/me\.testnet\.page/);
	assert.deepEqual(io.ran, []);
});

test('near deploy on mainnet says real tokens; --yes is passed on', async () => {
	const io = fakeIo({ files: nearSite });
	await main({ argv: ['near', 'deploy', './dist', '--account=me.near', '--yes'], env: {}, io });
	assert.deepEqual(io.built, [[...web4, './dist', 'me.near', '--network', 'mainnet', '--yes']]);
	assert.match(io.printed.join('\n'), /Real tokens/);
	assert.match(io.printed.join('\n'), /https:\/\/me\.near\.page/);
});

test('near deploy --deploy-contract warns and needs the word "yes"', async () => {
	const no = fakeIo({ files: nearSite, said: false });
	await main({
		argv: ['near', 'deploy', '-a', 'me.testnet', '--deploy-contract'],
		env: {},
		io: no
	});
	assert.deepEqual(no.asked, ['yes']);
	assert.deepEqual(no.built, []);
	assert.match(no.printed.join('\n'), /REPLACING any contract/);

	const yes = fakeIo({ files: nearSite });
	await main({
		argv: ['near', 'deploy', '-a', 'me.testnet', '--deploy-contract'],
		env: {},
		io: yes
	});
	assert.deepEqual(yes.built, [
		[...web4, 'dist', 'me.testnet', '--network', 'testnet', '--deploy-contract']
	]);
});

test('near deploy takes the account and key from the environment', async () => {
	const io = fakeIo({ files: { '/proj/dist/index.html': 'x' } });
	const env = { JBBJUNO_NEAR_ACCOUNT: 'site.me.near', NEAR_SIGNER_KEY: 'ed25519:secret' };
	assert.equal(await main({ argv: ['near', 'deploy', '-y'], env, io }), 0);
	assert.equal(io.built.length, 1);
	assert.doesNotMatch(io.printed.join('\n'), /secret/);
});

test('near deploy stops early on missing or bad input', async () => {
	for (const argv of [
		['near', 'deploy'],
		['near', 'deploy', '-a', 'Not Valid'],
		['near', 'deploy', '-a', 'abcdef0123'],
		['near', 'deploy', '-a', 'me.near', '-n', 'testnet'],
		['near', 'deploy', '-a', 'me.testnet', '-n', 'devnet'],
		['near', 'deploy', '-a', 'me.testnet', '--frobnicate'],
		['near', 'deploy', '-a', 'me.testnet', './missing'],
		['near', 'deploy', '-a', 'nokey.testnet'],
		['near', 'send', 'money']
	]) {
		const io = fakeIo({ files: nearSite });
		assert.equal(await main({ argv, env: {}, io }), 1, argv.join(' '));
		assert.deepEqual(io.built, [], argv.join(' '));
	}

	const quiet = fakeIo({ files: nearSite, isTTY: false });
	assert.equal(await main({ argv: ['near', 'deploy', '-a', 'me.testnet'], env: {}, io: quiet }), 1);
	assert.deepEqual(quiet.built, []);
});

test('the AI cannot suggest a near deploy', () => {
	assert.notEqual(rejectReason(['near', 'deploy']), null);
});

const motoko = {
	'/proj/counter.mo':
		'actor Counter { stable var n : Nat = 0; public func inc() : async Nat { n += 1; n }; }',
	'/proj/src/a.mo': 'actor A {}',
	'/proj/src/lib/b.mo': 'module B {}',
	'/proj/src/readme.txt': 'not motoko'
};

const moveAnswer = [
	'=== FILE: Move.toml ===',
	'[package]',
	'name = "counter"',
	'=== END FILE ===',
	'=== FILE: sources/counter.move ===',
	'module counter::counter {}',
	'=== END FILE ===',
	'=== NOTES ===',
	'- Nat became u64: check overflow.',
	'=== END NOTES ==='
].join('\n');

// The fake fetch wraps `answer` as an Anthropic text reply; pass the raw string through.
const modelSays = (text, extra = {}) => {
	const io = fakeIo({ files: motoko, ...extra });
	io.fetch = async (url, options) => {
		io.sent.push({ url, body: options?.body });
		return { ok: true, json: async () => ({ content: [{ type: 'text', text }] }) };
	};
	return io;
};

test('convert sends the Motoko, writes a new folder, and adds the notes file', async () => {
	const io = modelSays(moveAnswer);
	const code = await main({ argv: ['convert', 'counter.mo', '--to', 'sui'], env: withKey, io });
	assert.equal(code, 0);
	assert.deepEqual(io.asked, ['y']);
	assert.deepEqual(Object.keys(io.written).sort(), [
		'/proj/converted/counter-sui/CONVERSION_NOTES.md',
		'/proj/converted/counter-sui/Move.toml',
		'/proj/converted/counter-sui/sources/counter.move'
	]);
	assert.match(io.written['/proj/converted/counter-sui/CONVERSION_NOTES.md'], /first draft/);
	assert.match(io.written['/proj/converted/counter-sui/CONVERSION_NOTES.md'], /check overflow/);
	assert.match(io.sent[0].body, /stable var n/);
	assert.match(io.sent[0].body, /claude-sonnet-5-5/);
	assert.doesNotMatch(io.sent[0].body, /test-key/);
	assert.match(io.printed.join('\n'), /Your code goes to anthropic/);
	assert.deepEqual(io.ran, []);
	assert.deepEqual(io.built, []);
});

test('convert takes a folder of .mo files and a NEAR target', async () => {
	const near = '=== FILE: src/lib.rs ===\n// contract\n=== END FILE ===\n=== NOTES ===\n- x';
	const io = modelSays(near);
	const code = await main({
		argv: ['convert', 'src', '-t', 'near', '-o', 'out', '-y'],
		env: withKey,
		io
	});
	assert.equal(code, 0);
	assert.match(io.sent[0].body, /SOURCE: a\.mo/);
	assert.match(io.sent[0].body, /SOURCE: lib\/b\.mo/);
	assert.doesNotMatch(io.sent[0].body, /not motoko/);
	assert.ok('/proj/out/src/lib.rs' in io.written);
});

test('convert sends nothing without a yes', async () => {
	const no = modelSays(moveAnswer, { said: false });
	await main({ argv: ['convert', 'counter.mo', '--to', 'sui'], env: withKey, io: no });
	assert.equal(no.sent.length, 0);
	assert.deepEqual(no.written, {});

	const quiet = modelSays(moveAnswer, { isTTY: false });
	assert.equal(
		await main({ argv: ['convert', 'counter.mo', '--to', 'sui'], env: withKey, io: quiet }),
		1
	);
	assert.equal(quiet.sent.length, 0);
});

test('convert stops early on bad input, an existing folder, or no model', async () => {
	for (const argv of [
		['convert'],
		['convert', 'counter.mo'],
		['convert', 'counter.mo', '--to', 'solana'],
		['convert', 'missing.mo', '--to', 'sui'],
		['convert', 'src/readme.txt', '--to', 'sui'],
		['convert', 'counter.mo', '--to', 'sui', '--out', 'src'],
		['convert', 'counter.mo', '--to', 'sui', '--frobnicate']
	]) {
		const io = modelSays(moveAnswer);
		assert.equal(await main({ argv, env: withKey, io }), 1, argv.join(' '));
		assert.equal(io.sent.length, 0, argv.join(' '));
	}

	const none = modelSays(moveAnswer);
	const code = await main({
		argv: ['convert', 'counter.mo', '--to', 'sui'],
		env: { JBBJUNO_AI: 'off' },
		io: none
	});
	assert.equal(code, 1);
	assert.deepEqual(none.written, {});
});

test('convert writes nothing when the answer is unusable', async () => {
	for (const text of [
		'Sure! Here is your contract.',
		'=== FILE: ../../.ssh/authorized_keys ===\nx\n=== END FILE ===',
		'=== FILE: /etc/passwd.move ===\nx\n=== END FILE ===',
		'=== FILE: sources/run.sh ===\nx\n=== END FILE ===',
		'=== FILE: sources/a.move ===\nx\n=== END FILE ===\n=== FILE: sources/b.move ===\ncut off',
		'=== FILE: a.move ===\nx\n=== END FILE ===\n=== FILE: a.move ===\ny\n=== END FILE ==='
	]) {
		const io = modelSays(text);
		const code = await main({
			argv: ['convert', 'counter.mo', '--to', 'sui', '-y'],
			env: withKey,
			io
		});
		assert.equal(code, 1, text.slice(0, 40));
		assert.deepEqual(io.written, {}, text.slice(0, 40));
	}
});

test('the answer parser keeps file contents exactly and tolerates missing notes', () => {
	const { files, notes } = parseAnswer({
		text: '=== FILE: sources/a.move ===\nline 1\n\n  line 3\n=== END FILE ===',
		target: 'sui'
	});
	assert.deepEqual(files, [{ path: 'sources/a.move', content: 'line 1\n\n  line 3\n' }]);
	assert.equal(notes, '');
});

const LOG = '/proj/.jbbjuno/deploys.jsonl';

test('a deploy that worked leaves a receipt, a failed one does not', async () => {
	const io = fakeIo({
		files: { ...site, '/proj/dist/ws-resources.json': '{"object_id":"0xabc"}' }
	});
	await main({ argv: ['walrus', 'deploy', '-y', '-e', '3'], env: {}, io });
	const [entry] = io.files[LOG].trim()
		.split('\n')
		.map((line) => JSON.parse(line));
	assert.deepEqual(entry, {
		at: '2026-12-07T10:00:00.000Z',
		host: 'walrus',
		network: 'testnet',
		directory: 'dist',
		epochs: '3',
		site: '0xabc'
	});
	assert.match(io.printed.join('\n'), /RECEIPT/);
	assert.match(io.printed.join('\n'), /jbbjuno's cut: \$0\.00/);

	const failed = fakeIo({ files: site });
	failed.runBinary = async () => 1;
	assert.equal(await main({ argv: ['walrus', 'deploy', '-y'], env: {}, io: failed }), 1);
	assert.equal(failed.files[LOG], undefined);
	assert.doesNotMatch(failed.printed.join('\n'), /RECEIPT/);
});

test('a receipt that cannot be filed does not fail the deploy', async () => {
	const io = fakeIo({ files: site });
	io.appendText = () => {
		throw new Error('read-only disk');
	};
	assert.equal(await main({ argv: ['walrus', 'deploy', '-y'], env: {}, io }), 0);
	assert.match(io.printed.join('\n'), /not on file/);
});

test('near deploys are on the receipt list too', async () => {
	const io = fakeIo({ files: nearSite });
	await main({ argv: ['near', 'deploy', '-a', 'me.testnet', '-y'], env: {}, io });
	await main({ argv: ['receipts'], env: {}, io });
	const text = io.printed.join('\n');
	assert.match(text, /1 deploy on file/);
	assert.match(text, /NEAR web4 \(testnet\)/);
	assert.match(text, /https:\/\/me\.testnet\.page/);

	const empty = fakeIo();
	assert.equal(await main({ argv: ['receipts'], env: {}, io: empty }), 0);
	assert.match(empty.printed.join('\n'), /No receipts/);
});

const walrusLog = (entries) => ({
	[LOG]: entries.map((entry) => JSON.stringify({ host: 'walrus', ...entry })).join('\n') + '\n'
});

test('walrus status gives the early date, not the hopeful one', async () => {
	const io = fakeIo({
		files: walrusLog([
			{ at: '2026-12-01T10:00:00.000Z', network: 'testnet', directory: 'old', epochs: '2' },
			{ at: '2026-12-01T10:00:00.000Z', network: 'testnet', directory: 'dist', epochs: '5' },
			{ at: '2026-12-06T10:00:00.000Z', network: 'testnet', directory: 'dist', epochs: '10' },
			{ at: '2026-11-01T00:00:00.000Z', network: 'mainnet', directory: 'dist', epochs: '2' },
			{ at: '2026-12-06T12:00:00.000Z', network: 'testnet', directory: 'soon', epochs: '2' }
		])
	});
	assert.equal(await main({ argv: ['is', 'the', 'walrus', 'hungry?'], env: {}, io }), 0);
	const text = io.printed.join('\n');
	// old: 2 testnet epochs from Dec 1 → between Dec 2 and Dec 3; it is Dec 7.
	assert.match(text, /STARVED {3}expired\n {4}old on testnet/);
	// dist/testnet: only the latest deploy counts. 10 epochs from Dec 6 → earliest Dec 15.
	assert.match(text, /FED {7}at least 8 days left\n {4}dist on testnet/);
	assert.match(text, /expires between 2026-12-15 and 2026-12-16/);
	// dist/mainnet: 2 epochs of 14 days from Nov 1 → between Nov 15 and Nov 29.
	assert.match(text, /STARVED {3}expired\n {4}dist on mainnet/);
	// soon: 2 epochs from Dec 6 12:00 → earliest Dec 7 12:00, two hours away.
	assert.match(text, /PECKISH {3}less than a day left\n {4}soon on testnet/);
	assert.match(text, /feed it: {2}jbbjuno walrus deploy dist -n testnet -e 10/);
	assert.deepEqual(io.built, []);
});

test('walrus status in the uncertain window says it may have expired', async () => {
	const io = fakeIo({
		files: walrusLog([
			{ at: '2026-12-05T12:00:00.000Z', network: 'testnet', directory: 'dist', epochs: '2' }
		])
	});
	await main({ argv: ['walrus', 'status'], env: {}, io });
	assert.match(io.printed.join('\n'), /HUNGRY {4}may already have expired/);

	const none = fakeIo();
	assert.equal(await main({ argv: ['walrus', 'status'], env: {}, io: none }), 0);
	assert.match(none.printed.join('\n'), /No Walrus deploys on file/);
});

// A juno whose snapshot download really leaves a file behind.
const downloads = (io) => {
	const file = '/proj/.snapshots/0x01/chunk-0';

	io.runJuno = async (args) => {
		io.ran.push(args);

		if (args[1] === 'download') {
			io.files[file] = 'data';
			io.mtimes = { [file]: (io.mtimes?.[file] ?? 0) + 1 };
		}

		return 0;
	};

	return io;
};

const upstream =
	(overrides = {}) =>
	async (url) => {
		if (url in overrides) {
			return overrides[url]();
		}

		const data = url.includes('registry.npmjs.org')
			? { version: '0.15.6' }
			: url.includes('cdn.juno.build')
				? { satellites: ['0.2.1'] }
				: url.includes('hub.docker.com')
					? { last_updated: '2026-05-01T00:00:00Z' }
					: url.includes('api.github.com')
						? { archived: false, pushed_at: '2026-06-02T00:00:00Z' }
						: {};

		return {
			ok: true,
			status: 200,
			headers: {
				get: () =>
					url.includes('juno.build') && !url.includes('cdn') ? 'text/html' : 'application/json'
			},
			json: async () => data
		};
	};

test('pulse reports everything alive when it is', async () => {
	const io = fakeIo();
	io.fetch = upstream();
	assert.equal(await main({ argv: ['is', 'it', 'dead', 'yet'], env: {}, io }), 0);
	const text = io.printed.join('\n');
	assert.equal((text.match(/ALIVE/g) ?? []).length, CHECKS.length);
	assert.match(text, /Not dead yet\. Everything upstream still answers\./);
	assert.match(text, /latest Satellite 0\.2\.1/);
	assert.deepEqual(io.ran, []);
});

test('pulse tells gone, changed and unknown apart', async () => {
	const io = fakeIo();
	io.fetch = upstream({
		'https://console.juno.build': () => ({ ok: false, status: 404 }),
		'https://juno.build': () => {
			throw new Error('timeout');
		},
		'https://registry.npmjs.org/@junobuild%2fcli/latest': () => ({
			ok: true,
			status: 200,
			headers: { get: () => 'application/json' },
			json: async () => ({ version: '0.15.6', deprecated: 'no longer maintained' })
		}),
		'https://api.github.com/repos/junobuild/juno': () => ({
			ok: true,
			status: 200,
			headers: { get: () => 'application/json' },
			json: async () => ({ archived: true, pushed_at: '2026-06-02T00:00:00Z' })
		})
	});
	await main({ argv: ['pulse'], env: {}, io });
	const text = io.printed.join('\n');
	assert.match(text, /GONE {5}Hosted Console/);
	assert.match(text, /\?\?\? {6}Docs site .* no answer/);
	assert.match(text, /CHANGED {2}CLI on npm .* marked deprecated/);
	assert.match(text, /CHANGED {2}Source repository .* archived/);
	assert.match(text, /1 piece is gone/);

	const json = fakeIo();
	json.fetch = upstream();
	await main({ argv: ['pulse', '--json'], env: {}, io: json });
	assert.equal(JSON.parse(json.printed.join('')).results.length, CHECKS.length);
});

test('pulse blames the connection when nothing answers', async () => {
	const io = fakeIo();
	await main({ argv: ['pulse'], env: {}, io });
	assert.match(io.printed.join('\n'), /more likely your connection/);
});

test('backup downloads, then files the config and who you are', async () => {
	const io = downloads(fakeIo({ files: { '/proj/juno.config.ts': 'export default {}' } }));
	assert.equal(await main({ argv: ['save', 'everything'], env: {}, io }), 0);
	assert.deepEqual(io.ran, [['snapshot', 'download', '--target', 'satellite']]);
	assert.deepEqual(io.captured, [['whoami'], ['status']]);
	const folder = '/proj/jbbjuno-backup/2026-12-07-100000';
	assert.deepEqual(Object.keys(io.written).sort(), [
		`${folder}/README.md`,
		`${folder}/juno.config.ts`,
		`${folder}/status.txt`,
		`${folder}/whoami.txt`
	]);
	assert.match(io.written[`${folder}/README.md`], /snapshot upload --target satellite/);
});

test('backup --fresh snapshots first and passes the options on', async () => {
	const io = downloads(fakeIo());
	await main({ argv: ['backup', '--fresh', '-t', 'o', '--mode', 'staging'], env: {}, io });
	assert.deepEqual(io.ran, [
		['snapshot', 'create', '--target', 'orbiter', '--mode', 'staging'],
		['snapshot', 'download', '--target', 'orbiter', '--mode', 'staging']
	]);
	assert.deepEqual(io.captured, [
		['whoami', '--mode', 'staging'],
		['status', '--mode', 'staging']
	]);
});

test('backup writes nothing when the download fails, and never restores', async () => {
	const io = fakeIo();
	io.runJuno = async (args) => {
		io.ran.push(args);
		return 1;
	};
	assert.equal(await main({ argv: ['backup'], env: {}, io }), 1);
	assert.deepEqual(io.written, {});
	assert.match(io.printed.join('\n'), /backup --fresh/);

	// The real CLI exits 0 for "No config file found". Nothing arrived, so it is not a backup.
	const quiet = fakeIo({ files: { '/proj/.snapshots/0x01/chunk-0': 'old' } });
	assert.equal(await main({ argv: ['backup'], env: {}, io: quiet }), 1);
	assert.deepEqual(quiet.written, {});
	assert.deepEqual(quiet.captured, []);
	assert.doesNotMatch(quiet.printed.join('\n'), /Saved/);

	// Downloading the same snapshot again still counts: the files are rewritten.
	const again = downloads(fakeIo({ files: { '/proj/.snapshots/0x01/chunk-0': 'old' } }));
	assert.equal(await main({ argv: ['backup'], env: {}, io: again }), 0);

	const bad = fakeIo();
	assert.equal(await main({ argv: ['backup', '--target', 'everything'], env: {}, io: bad }), 1);
	assert.equal(await main({ argv: ['backup', '--restore'], env: {}, io: bad }), 1);
	assert.deepEqual(bad.ran, []);
});

test('the block-letter banner shows only where it can be drawn', async () => {
	const fancy = fakeIo();
	Object.assign(fancy, { unicode: true, color: true, columns: 100 });
	await main({ argv: [], env: {}, io: fancy });
	assert.match(fancy.printed[0], /██╗/);
	assert.match(fancy.printed[0], /\x1b\[33m/);
	assert.match(fancy.printed[0], /same engine\. new sticker\. \$0\.00/);
	assert.match(fancy.printed[0], /Three ways to use it/);
	assert.ok(
		banner(fancy)
			.split('\n')
			.every((line) => [...line.replace(/\x1b\[\d+m/g, '')].length <= WORDMARK_WIDTH + 2)
	);

	for (const limits of [{ unicode: false, columns: 100 }, { unicode: true, columns: 61 }, {}]) {
		const plain = fakeIo();
		Object.assign(plain, limits);
		await main({ argv: ['help'], env: {}, io: plain });
		assert.doesNotMatch(plain.printed[0], /█/);
		assert.match(plain.printed[0], /^jbbjuno · same engine, new sticker · \$0\.00/);
	}

	const mono = fakeIo();
	Object.assign(mono, { unicode: true, color: false, columns: 80 });
	assert.doesNotMatch(banner(mono), /\x1b/);
});

test('commands that do work never print the banner', async () => {
	const io = fakeIo({ files: site });
	Object.assign(io, { unicode: true, color: true, columns: 100 });
	await main({ argv: ['walrus', 'deploy', '-y'], env: {}, io });
	await main({ argv: ['receipts'], env: {}, io });
	await main({ argv: ['wat'], env: {}, io });
	assert.doesNotMatch(io.printed.join('\n'), /█/);
});
