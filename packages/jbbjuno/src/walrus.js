// `jbbjuno walrus`: put a built static site on Walrus Sites (Sui).
//
// This wraps Mysten's `site-builder` the same way the rest of jbbjuno wraps `juno`.
// It uploads files only. Datastore, auth and functions are Juno Satellite features and do not
// move with it: a frontend deployed here still talks to its Satellite on ICP, if it has one.

import { join, resolve } from 'node:path';

const NETWORKS = ['testnet', 'mainnet'];
const EPOCH_DAYS = { testnet: 1, mainnet: 14 };
const MAX_EPOCHS = 53;
const BUILD_DIRS = ['build', 'dist', 'out', '_site', 'public'];

export const WALRUS_HELP = [
	'jbbjuno walrus: put a built static site on Walrus Sites (Sui)',
	'',
	'  jbbjuno walrus deploy [directory] [options]',
	'',
	'Options:',
	'  -n, --network <name>   testnet (default) or mainnet',
	'  -e, --epochs <n|max>   how long to store it. Default 1. One epoch is 1 day on testnet,',
	`                         14 days on mainnet. At most ${MAX_EPOCHS}.`,
	'  --object-id <id>       update this existing site (normally read from ws-resources.json)',
	'  -y, --yes              do not ask before spending',
	'  -h, --help             this text',
	'',
	'With no directory, it uses "source" from juno.config, then build, dist, out, _site, public.',
	'Any other option is handed to site-builder as is.',
	'',
	'Everything else goes straight to site-builder:',
	'  jbbjuno walrus sitemap --id <OBJECT_ID>',
	'  jbbjuno walrus convert <OBJECT_ID>',
	'',
	'It costs WAL (storage) and SUI (gas) from the wallet site-builder is set up with.',
	'It uploads files only: no datastore, no auth, no functions.'
].join('\n');

const INSTALL_HELP = [
	'site-builder is not installed. It is the tool that does the upload.',
	'',
	'  curl -sSfL https://raw.githubusercontent.com/Mystenlabs/suiup/main/install.sh | sh',
	'  suiup install site-builder@mainnet',
	'',
	'Then its config (replace testnet with mainnet if that is your target):',
	'',
	'  mkdir -p ~/.config/walrus',
	'  curl https://raw.githubusercontent.com/MystenLabs/walrus-sites/refs/heads/testnet/sites-config.yaml \\',
	'    -o ~/.config/walrus/sites-config.yaml',
	'',
	'It also needs the walrus CLI and a Sui wallet holding SUI and WAL.',
	'Guide: https://docs.wal.app/docs/sites/getting-started/using-the-site-builder'
].join('\n');

const AFTER = {
	testnet:
		'Testnet has no public portal. To look at the site, run a local portal or use a community one:\n' +
		'https://docs.wal.app/docs/sites/portals/deploy-locally',
	mainnet:
		'On mainnet, wal.app only serves sites that have a SuiNS name. Point a name at the site object ID\n' +
		'printed above, then open https://<name>.wal.app'
};

// Returns { options } or { error }.
export const parseDeployArgs = (args) => {
	const options = { network: 'testnet', epochs: '1', yes: false, help: false, extra: [] };
	const positional = [];

	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		const [flag, inline] = arg.startsWith('--') ? arg.split(/=(.*)/s) : [arg, undefined];
		const value = () => inline ?? args[++i];

		if (flag === '-n' || flag === '--network') {
			options.network = value();
		} else if (flag === '-e' || flag === '--epochs') {
			options.epochs = value();
		} else if (flag === '--object-id') {
			options.objectId = value();
		} else if (flag === '-y' || flag === '--yes') {
			options.yes = true;
		} else if (flag === '-h' || flag === '--help') {
			options.help = true;
		} else if (arg.startsWith('-')) {
			options.extra.push(arg);
		} else {
			positional.push(arg);
		}
	}

	if (!NETWORKS.includes(options.network)) {
		return { error: `--network must be one of: ${NETWORKS.join(', ')}` };
	}

	const epochs = Number(options.epochs);
	const validEpochs =
		options.epochs === 'max' || (Number.isInteger(epochs) && epochs >= 1 && epochs <= MAX_EPOCHS);

	if (!validEpochs) {
		return { error: `--epochs must be a whole number from 1 to ${MAX_EPOCHS}, or "max"` };
	}

	if (options.objectId !== undefined && !/^0x[0-9a-fA-F]+$/.test(options.objectId)) {
		return { error: '--object-id must look like 0x…' };
	}

	if (positional.length > 1) {
		return { error: `Expected one directory, got ${positional.length}: ${positional.join(' ')}` };
	}

	return { options: { ...options, directory: positional[0] } };
};

// The folder Juno itself would deploy, when the project says so.
const junoSource = (io) => {
	for (const name of ['juno.config.ts', 'juno.config.mjs', 'juno.config.js', 'juno.config.json']) {
		const text = io.readText(join(io.cwd, name));
		const match = text?.match(/["']?source["']?\s*:\s*["'`]([^"'`]+)["'`]/);

		if (match) {
			return match[1];
		}
	}

	return null;
};

const findDirectory = ({ given, io }) => {
	if (given !== undefined) {
		return io.isDirectory(resolve(io.cwd, given)) ? given : null;
	}

	return (
		[junoSource(io), ...BUILD_DIRS].find(
			(dir) => dir !== null && io.isFile(resolve(io.cwd, dir, 'index.html'))
		) ?? null
	);
};

const duration = ({ epochs, network }) => {
	const count = epochs === 'max' ? MAX_EPOCHS : Number(epochs);
	const days = count * EPOCH_DAYS[network];
	return `${epochs === 'max' ? `max (${count})` : count} epoch${count === 1 ? '' : 's'}, about ${days} day${days === 1 ? '' : 's'}`;
};

const deploy = async ({ args, io, confirmed }) => {
	const { options, error } = parseDeployArgs(args);

	if (error !== undefined) {
		io.err(`${error}\n\n${WALRUS_HELP}`);
		return 1;
	}

	if (options.help) {
		io.out(WALRUS_HELP);
		return 0;
	}

	if (!io.hasBinary('site-builder')) {
		io.err(INSTALL_HELP);
		return 1;
	}

	const directory = findDirectory({ given: options.directory, io });

	if (directory === null) {
		io.err(
			options.directory === undefined
				? 'I could not find a built site here (no index.html in build, dist, out, _site or public).\nBuild your site first, or name the folder: jbbjuno walrus deploy ./my-build'
				: `"${options.directory}" is not a folder.`
		);
		return 1;
	}

	const { network, epochs, objectId, extra } = options;
	const existing =
		objectId ??
		io
			.readText(resolve(io.cwd, directory, 'ws-resources.json'))
			?.match(/"object_id"\s*:\s*"(0x[0-9a-fA-F]+)"/)?.[1];

	const command = [
		`--context=${network}`,
		'deploy',
		'--epochs',
		epochs,
		...(objectId !== undefined ? ['--object-id', objectId] : []),
		...extra,
		directory
	];

	io.out(
		[
			`Walrus Sites · ${network}`,
			`  Folder:   ${directory}`,
			`  Stored:   ${duration({ epochs, network })}. After that it expires unless you deploy again.`,
			`  Site:     ${existing !== undefined ? `update ${existing}` : 'new'}`,
			`  Pays:     WAL for storage and SUI for gas, from the wallet site-builder uses${network === 'mainnet' ? '. Real tokens.' : ' (testnet tokens).'}`,
			`  Runs:     site-builder ${command.join(' ')}`,
			''
		].join('\n')
	);

	if (!options.yes && !confirmed) {
		if (!io.isTTY) {
			io.err('Not deploying: nobody is here to say yes. Add --yes to deploy without asking.');
			return 1;
		}

		const approved =
			network === 'mainnet'
				? await io.confirm('This spends real WAL and SUI. Type "yes" to deploy: ', 'yes')
				: await io.confirm('Deploy? [y/N] ', 'y');

		if (!approved) {
			io.out('Okay. Nothing was deployed.');
			return 0;
		}
	}

	const code = await io.runBinary('site-builder', command);

	if (code === 0) {
		io.out(`\n${AFTER[network]}`);
	}

	return code;
};

export const walrus = async ({ args, io, confirmed = false }) => {
	const [sub, ...rest] = args;

	if (sub === undefined || sub === 'help' || sub === '--help' || sub === '-h') {
		io.out(WALRUS_HELP);
		return 0;
	}

	if (sub === 'deploy') {
		return await deploy({ args: rest, io, confirmed });
	}

	if (!io.hasBinary('site-builder')) {
		io.err(INSTALL_HELP);
		return 1;
	}

	return await io.runBinary('site-builder', args);
};
