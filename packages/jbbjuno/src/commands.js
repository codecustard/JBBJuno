// Reference of the upstream `juno` CLI (@junobuild/cli v0.15.6), taken from its own `--help` output.
// Used for three things: deciding what passes straight through, telling the AI what exists,
// and checking that whatever the AI suggests is a real command.

export const COMMANDS = {
	config: {
		about: 'Manage your project configuration',
		subs: {
			apply: 'Apply configuration to satellite.',
			init: 'Set up your project by creating a config file.'
		}
	},
	emulator: {
		about: 'Handle tasks related to the emulator like starting/stopping a local network.',
		subs: {
			clear: 'Clear the local emulator state (volume and container).',
			pull: 'Pull the latest emulator image.',
			start: 'Start the emulator for local development.',
			stop: 'Stop the local network.',
			wait: 'Wait until the emulator is ready.'
		}
	},
	functions: {
		about: "Build and upgrade your satellite's serverless functions.",
		subs: {
			build: 'Build your functions.',
			init: 'Scaffold the necessary files for developing your serverless functions.',
			publish: 'Publish a new version of your functions.',
			upgrade: "Upgrade your satellite's serverless functions."
		}
	},
	hosting: {
		about: 'Deploy or clear the frontend code of your app on your satellite.',
		subs: {
			clear: 'Remove frontend files (JS, HTML, CSS, etc.) from your satellite.',
			deploy: 'Deploy your app to your satellite.',
			prune:
				'Remove stale frontend files from your satellite that are no longer in your build output.'
		}
	},
	login: { about: 'Generate an authentication for use in non-interactive environments.' },
	logout: { about: 'Log out of the current device.' },
	open: { about: 'Open your satellite in your browser.' },
	run: { about: 'Run a custom script in the CLI context.' },
	snapshot: {
		about: 'Handle snapshot-related tasks.',
		subs: {
			create: 'Create a snapshot of your current state.',
			delete: 'Delete an existing snapshot.',
			download: 'Download a snapshot to offline files.',
			list: 'List the existing snapshot.',
			upload: 'Upload a snapshot from offline files.',
			restore: 'Restore a previously created snapshot.'
		}
	},
	start: { about: 'Start a module.' },
	stop: { about: 'Stop a module.' },
	status: { about: 'Check the status of the modules.' },
	upgrade: { about: 'Upgrade a module to a new version.' },
	version: {
		about: 'Manage version related tasks.',
		subs: { check: 'Configure the weekly version check.' }
	},
	whoami: {
		about: 'Display your current profile, access key, and links to your satellite.'
	},
	// Not a juno command: handled by jbbjuno itself (src/walrus.js).
	walrus: {
		about: 'Walrus Sites on Sui, a different host from Juno. Only when the request names Walrus.',
		subs: {
			deploy: 'Upload the built static site to Walrus Sites (testnet, 1 epoch).'
		}
	}
};

// Words the real CLI understands as a first argument. Anything else is a shortcut or a question.
export const PASSTHROUGH = new Set([...Object.keys(COMMANDS), 'fn', 'help']);

// The AI may never suggest these. `run` executes an arbitrary script.
export const AI_BLOCKED = new Set(['run']);

// Flags the AI may add, with the values each one accepts. Everything else is refused.
export const AI_FLAGS = {
	'-t': ['satellite', 'mission-control', 'orbiter', 's', 'm', 'o'],
	'--target': ['satellite', 'mission-control', 'orbiter', 's', 'm', 'o'],
	'-m': ['production', 'staging', 'development'],
	'--mode': ['production', 'staging', 'development'],
	'-b': ['chrome', 'firefox', 'edge'],
	'--browser': ['chrome', 'firefox', 'edge'],
	'-c': null,
	'--console': null,
	'-e': null,
	'--emulator': null,
	'-h': null,
	'--help': null,
	'--no-snapshot': null,
	'--clear-chunks': null,
	'-r': null,
	'--reset': null
};

// Commands that change or remove something you might miss. The AI layer asks for a typed "yes".
const DANGER = new Set([
	'config apply',
	'emulator clear',
	'functions publish',
	'functions upgrade',
	'hosting clear',
	'hosting deploy',
	'hosting prune',
	'logout',
	'snapshot delete',
	'snapshot restore',
	'snapshot upload',
	'stop',
	'upgrade',
	'walrus deploy'
]);

export const isDangerous = (args) => {
	const [cmd, sub] = args;
	const name = cmd === 'fn' ? 'functions' : cmd;
	return (
		DANGER.has(name) ||
		DANGER.has(`${name} ${sub}`) ||
		args.includes('--reset') ||
		args.includes('-r')
	);
};

// Plain-text reference handed to the model.
export const referenceText = () =>
	Object.entries(COMMANDS)
		.filter(([name]) => !AI_BLOCKED.has(name))
		.map(([name, { about, subs }]) => {
			const lines = [`${name}: ${about}`];
			for (const [sub, text] of Object.entries(subs ?? {})) {
				lines.push(`  ${name} ${sub}: ${text}`);
			}
			return lines.join('\n');
		})
		.join('\n');

// Returns null when the suggestion is acceptable, otherwise the reason it is not.
export const rejectReason = (args) => {
	if (!Array.isArray(args) || args.length === 0 || args.some((a) => typeof a !== 'string')) {
		return 'not a list of words';
	}

	const [cmd, ...rest] = args;

	if (!(cmd in COMMANDS)) {
		return `"${cmd}" is not a juno command`;
	}

	if (AI_BLOCKED.has(cmd)) {
		return `"${cmd}" is not something I am allowed to pick for you`;
	}

	const { subs } = COMMANDS[cmd];
	let flags = rest;

	if (subs !== undefined) {
		const [sub, ...afterSub] = rest;

		if (sub === undefined || !(sub in subs)) {
			return `"${cmd}" needs one of: ${Object.keys(subs).join(', ')}`;
		}

		flags = afterSub;
	}

	if (cmd === 'walrus' && flags.length > 0) {
		return 'I am not allowed to add options to a Walrus deploy';
	}

	for (let i = 0; i < flags.length; i++) {
		const flag = flags[i];

		if (!(flag in AI_FLAGS)) {
			return `"${flag}" is not a flag I am allowed to add`;
		}

		const values = AI_FLAGS[flag];

		if (values !== null) {
			const value = flags[++i];

			if (!values.includes(value)) {
				return `"${flag}" needs one of: ${values.join(', ')}`;
			}
		}
	}

	return null;
};
