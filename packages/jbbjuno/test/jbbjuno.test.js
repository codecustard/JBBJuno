import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDangerous, rejectReason } from '../src/commands.js';
import { main } from '../src/main.js';

// A fake terminal: records what was printed and what would have been run.
const fakeIo = ({ answer = null, said = true, isTTY = true } = {}) => {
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
