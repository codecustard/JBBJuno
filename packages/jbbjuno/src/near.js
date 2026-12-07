// `jbbjuno near`: put a built static site on NEAR as a web4 site (https://<account>.page).
//
// This wraps `web4-deploy` (github.com/vgrichina/web4-deploy), fetched with npx the first time.
// It uploads the files to NEARFS and points the account's web4 contract at them.
// Files only: datastore, auth and functions are Juno Satellite features and do not move with it.

import { join } from 'node:path';
import { record } from './log.js';
import { NO_SITE, findDirectory } from './site-dir.js';

// Pinned, so everyone runs the version this wrapper was written against.
export const WEB4_DEPLOY = 'web4-deploy@0.8.0';

const NETWORKS = ['testnet', 'mainnet'];

export const NEAR_HELP = [
	'jbbjuno near: put a built static site on NEAR (web4)',
	'',
	'  jbbjuno near deploy [directory] --account <name.testnet | name.near> [options]',
	'',
	'Options:',
	'  -a, --account <id>     the NEAR account the site lives on. Or set JBBJUNO_NEAR_ACCOUNT.',
	'  -n, --network <name>   testnet or mainnet. Worked out from the account name when it',
	'                         ends in .testnet or .near.',
	'  --deploy-contract      first deploy only: install the small web4 contract on the account.',
	'                         This REPLACES any contract already on that account.',
	'  -y, --yes              do not ask before spending',
	'  -h, --help             this text',
	'',
	'With no directory, it uses "source" from juno.config, then build, dist, out, _site, public.',
	'',
	'It needs a key for the account: ~/.near-credentials/<network>/<account>.json,',
	'or NEAR_SIGNER_KEY (and NEAR_SIGNER_ACCOUNT) in the environment.',
	'It costs NEAR from that account. The upload tool shows an estimate and asks first.',
	'It uploads files only: no datastore, no auth, no functions.'
].join('\n');

// Returns { options } or { error }.
export const parseNearArgs = ({ args, env }) => {
	const options = { yes: false, help: false, deployContract: false };
	const positional = [];

	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		const [flag, inline] = arg.startsWith('--') ? arg.split(/=(.*)/s) : [arg, undefined];
		const value = () => inline ?? args[++i];

		if (flag === '-a' || flag === '--account') {
			options.account = value();
		} else if (flag === '-n' || flag === '--network') {
			options.network = value();
		} else if (flag === '--deploy-contract') {
			options.deployContract = true;
		} else if (flag === '-y' || flag === '--yes') {
			options.yes = true;
		} else if (flag === '-h' || flag === '--help') {
			options.help = true;
		} else if (arg.startsWith('-')) {
			return { error: `I do not know the option ${arg}` };
		} else {
			positional.push(arg);
		}
	}

	if (options.help) {
		return { options };
	}

	const account = options.account ?? env.JBBJUNO_NEAR_ACCOUNT;

	if (account === undefined || account === '') {
		return { error: 'Which account? Add --account <name.testnet | name.near>' };
	}

	if (!/^[a-z0-9]([a-z0-9._-]{0,62}[a-z0-9])?$/.test(account)) {
		return { error: `"${account}" does not look like a NEAR account name` };
	}

	const implied = account.endsWith('.near')
		? 'mainnet'
		: account.endsWith('.testnet')
			? 'testnet'
			: undefined;
	const network = options.network ?? implied;

	if (network === undefined) {
		return {
			error: 'I cannot tell the network from that account name. Add --network testnet or mainnet'
		};
	}

	if (!NETWORKS.includes(network)) {
		return { error: `--network must be one of: ${NETWORKS.join(', ')}` };
	}

	if (implied !== undefined && implied !== network) {
		return { error: `${account} is a ${implied} account, but --network says ${network}` };
	}

	if (positional.length > 1) {
		return { error: `Expected one directory, got ${positional.length}: ${positional.join(' ')}` };
	}

	return { options: { ...options, account, network, directory: positional[0] } };
};

const siteUrl = (account) =>
	/\.(near|testnet)$/.test(account) ? `https://${account.replace(/^web4\./, '')}.page` : null;

const deploy = async ({ args, env, io }) => {
	const { options, error } = parseNearArgs({ args, env });

	if (error !== undefined) {
		io.err(`${error}\n\n${NEAR_HELP}`);
		return 1;
	}

	if (options.help) {
		io.out(NEAR_HELP);
		return 0;
	}

	const { account, network, deployContract, yes } = options;
	const directory = findDirectory({ given: options.directory, io });

	if (directory === null) {
		io.err(
			options.directory === undefined
				? `${NO_SITE} Example: jbbjuno near deploy ./my-build --account ${account}`
				: `"${options.directory}" is not a folder.`
		);
		return 1;
	}

	if (!io.hasBinary('npx')) {
		io.err('npx is not on your PATH. It comes with Node.js and is needed to run the upload tool.');
		return 1;
	}

	const signer = env.NEAR_SIGNER_ACCOUNT ?? account;
	const keyFile = join(io.home, '.near-credentials', network, `${signer}.json`);
	const hasEnvKey = Boolean(env.NEAR_SIGNER_KEY);

	if (!hasEnvKey && !io.isFile(keyFile)) {
		io.err(
			[
				`I found no key for ${signer} on ${network}.`,
				'',
				'Do one of these:',
				`  put the account's access key at ${keyFile}`,
				'    (the NEAR CLI writes it there when you save a key to its "legacy keychain")',
				'  or set NEAR_SIGNER_KEY to an ed25519:… key, and NEAR_SIGNER_ACCOUNT if it is not this account',
				'',
				'NEAR accounts and keys: https://docs.near.org/tools/near-cli'
			].join('\n')
		);
		return 1;
	}

	const url = siteUrl(account);
	const command = [
		'-y',
		WEB4_DEPLOY,
		directory,
		account,
		'--network',
		network,
		...(yes ? ['--yes'] : []),
		...(deployContract ? ['--deploy-contract'] : [])
	];

	io.out(
		[
			`NEAR web4 · ${network}`,
			`  Folder:   ${directory}`,
			`  Account:  ${account}`,
			`  Site:     ${url ?? 'no public address for this account name; you would run your own gateway'}`,
			`  Signs as: ${signer}, with ${hasEnvKey ? 'NEAR_SIGNER_KEY' : keyFile}`,
			`  Contract: ${deployContract ? `installs the web4 contract on ${account}, REPLACING any contract already there` : 'unchanged (add --deploy-contract on the first deploy)'}`,
			`  Pays:     NEAR from ${signer}${network === 'mainnet' ? '. Real tokens.' : ' (testnet tokens).'} The upload tool shows an estimate${yes ? '.' : ' and asks before uploading.'}`,
			`  Runs:     npx ${command.join(' ')}`,
			'            (the first run downloads the upload tool, about 150 MB)',
			''
		].join('\n')
	);

	if (!yes) {
		if (!io.isTTY) {
			io.err('Not deploying: nobody is here to say yes. Add --yes to deploy without asking.');
			return 1;
		}

		// Replacing a contract cannot be undone by deploying again, so it gets its own question.
		if (
			deployContract &&
			!(await io.confirm(`This replaces any contract on ${account}. Type "yes" to go on: `, 'yes'))
		) {
			io.out('Okay. Nothing was deployed.');
			return 0;
		}
	}

	const code = await io.runBinary('npx', command);

	if (code === 0) {
		record({
			io,
			entry: { host: 'near', network, directory, account, ...(url ? { site: url } : {}) }
		});
	}

	return code;
};

export const near = async ({ args, env, io }) => {
	const [sub, ...rest] = args;

	if (sub === 'deploy') {
		return await deploy({ args: rest, env, io });
	}

	if (sub === undefined || sub === 'help' || sub === '--help' || sub === '-h') {
		io.out(NEAR_HELP);
		return 0;
	}

	io.err(`I only know "jbbjuno near deploy".\n\n${NEAR_HELP}`);
	return 1;
};
