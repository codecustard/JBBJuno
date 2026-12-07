// `jbbjuno pulse`: is upstream Juno still answering?
//
// Read-only. It asks eight public addresses whether they still respond and prints a board.
// "Answering" is not "maintained": upstream is deprecated either way. This only tells you which
// pieces you can still lean on today.

const TIMEOUT_MS = 8000;
const WRAPPED_CLI = '0.15.6';

const npmCheck = (name, extra = () => '') => ({
	url: `https://registry.npmjs.org/${name.replace('/', '%2f')}/latest`,
	read: (data) => ({
		state: data.deprecated ? 'changed' : 'alive',
		detail: data.deprecated
			? `${data.version}, marked deprecated on npm`
			: `${data.version} still installable${extra(data)}`
	})
});

export const CHECKS = [
	{
		name: 'Hosted Console',
		url: 'https://console.juno.build',
		read: () => ({ state: 'alive', detail: 'console.juno.build answers' })
	},
	{
		name: 'Docs site',
		url: 'https://juno.build',
		read: () => ({ state: 'alive', detail: 'juno.build answers' })
	},
	{
		name: 'Module downloads',
		url: 'https://cdn.juno.build/releases/metadata.json',
		read: (data) => ({
			state: 'alive',
			detail: `upgrades can still be fetched${data?.satellites?.[0] ? ` (latest Satellite ${data.satellites[0]})` : ''}`
		})
	},
	{
		name: 'CLI on npm',
		...npmCheck('@junobuild/cli', ({ version }) =>
			version === WRAPPED_CLI ? '' : ` (jbbjuno wraps ${WRAPPED_CLI})`
		)
	},
	{ name: 'Core library on npm', ...npmCheck('@junobuild/core') },
	{ name: 'Scaffolder on npm', ...npmCheck('create-juno') },
	{
		name: 'Emulator image',
		url: 'https://hub.docker.com/v2/repositories/junobuild/skylab/',
		read: (data) => ({
			state: 'alive',
			detail: `junobuild/skylab can be pulled${data?.last_updated ? ` (updated ${data.last_updated.slice(0, 10)})` : ''}`
		})
	},
	{
		name: 'Source repository',
		url: 'https://api.github.com/repos/junobuild/juno',
		read: (data) => ({
			state: data.archived ? 'changed' : 'alive',
			detail: `${data.archived ? 'archived (read-only)' : 'still there'}${data.pushed_at ? `, last push ${data.pushed_at.slice(0, 10)}` : ''}`
		})
	}
];

const LABEL = { alive: 'ALIVE  ', changed: 'CHANGED', gone: 'GONE   ', unknown: '???    ' };

const check = async ({ name, url, read }, fetchFn) => {
	try {
		const response = await fetchFn(url, {
			headers: { accept: 'application/json, text/html' },
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});

		if (response.status === 404 || response.status === 410) {
			return { name, state: 'gone', detail: `not found (HTTP ${response.status})` };
		}

		if (!response.ok) {
			return { name, state: 'unknown', detail: `could not tell (HTTP ${response.status})` };
		}

		const type = response.headers?.get?.('content-type') ?? '';
		const data = type.includes('json') ? await response.json() : {};

		return { name, ...read(data) };
	} catch {
		return { name, state: 'unknown', detail: 'no answer' };
	}
};

const verdict = (results) => {
	const count = (state) => results.filter((result) => result.state === state).length;
	const [gone, unknown, changed] = [count('gone'), count('unknown'), count('changed')];

	if (unknown === results.length) {
		return 'Nothing answered at all. That is more likely your connection than Juno.';
	}

	if (gone === 0 && changed === 0 && unknown === 0) {
		return 'Not dead yet. Everything upstream still answers.';
	}

	if (gone === 0) {
		return changed + unknown === 1
			? 'Not dead yet, but look at the one line above that is not ALIVE.'
			: `Not dead yet, but look at the ${changed + unknown} lines above that are not ALIVE.`;
	}

	return `${gone} piece${gone === 1 ? ' is' : 's are'} gone. See the README's "What still works?" for what to use instead.`;
};

export const pulse = async ({ args, io }) => {
	if (args.includes('--help') || args.includes('-h')) {
		io.out(
			[
				'jbbjuno pulse: is upstream Juno still answering?',
				'',
				'  jbbjuno pulse          print the board',
				'  jbbjuno pulse --json   the same, for scripts',
				'',
				'Read-only. It asks eight public addresses and changes nothing.'
			].join('\n')
		);
		return 0;
	}

	const results = await Promise.all(CHECKS.map((item) => check(item, io.fetch)));

	if (args.includes('--json')) {
		io.out(JSON.stringify({ checked: io.now().toISOString(), results }, null, 2));
		return 0;
	}

	const width = Math.max(...results.map(({ name }) => name.length));

	io.out(
		[
			`Is it dead yet? Upstream Juno, checked ${io.now().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
			'',
			...results.map(
				({ name, state, detail }) => `  ${LABEL[state]}  ${name.padEnd(width)}  ${detail}`
			),
			'',
			verdict(results),
			'Answering is not the same as maintained: upstream is deprecated either way.'
		].join('\n')
	);

	return 0;
};
