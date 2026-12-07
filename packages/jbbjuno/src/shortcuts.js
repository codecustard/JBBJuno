// The cheeky layer. Fixed phrases, no AI, no network, no surprises.
// Each phrase maps to exactly one real command.

// Commands jbbjuno answers itself. Everything else belongs to juno.
export const OWN = new Set(['walrus', 'near', 'convert', 'pulse', 'backup', 'receipts']);

export const SHORTCUTS = [
	{ say: ['make werk', 'make work', 'werk'], run: ['emulator', 'start'] },
	{ say: ['no more werk', 'make stop'], run: ['emulator', 'stop'] },
	{ say: ['ship it', 'ship'], run: ['hosting', 'deploy'] },
	{ say: ['ship brain', 'ship functions'], run: ['functions', 'publish'] },
	{ say: ['wat', 'wat do'], run: ['status'] },
	{ say: ['who dis'], run: ['whoami'] },
	{ say: ['let me in'], run: ['login'] },
	{ say: ['open sesame'], run: ['open'] },
	{ say: ['save game'], run: ['snapshot', 'create'] },
	{ say: ['feed the walrus', 'ship to walrus'], run: ['walrus', 'deploy'] },
	{ say: ['is the walrus hungry', 'walrus hungry'], run: ['walrus', 'status'] },
	{ say: ['is it dead yet', 'dead yet'], run: ['pulse'] },
	{ say: ['save everything'], run: ['backup'] }
];

const normalize = (words) =>
	words
		.join(' ')
		.toLowerCase()
		.replace(/[^a-z0-9 ]/g, '')
		.replace(/\s+/g, ' ')
		.trim();

export const findShortcut = (words) => {
	const phrase = normalize(words);
	return SHORTCUTS.find(({ say }) => say.includes(phrase))?.run ?? null;
};

export const shortcutsText = () =>
	SHORTCUTS.map(
		({ say, run }) =>
			`  jbbjuno ${say[0].padEnd(21)} → ${OWN.has(run[0]) ? 'jbbjuno' : 'juno'} ${run.join(' ')}`
	).join('\n');
