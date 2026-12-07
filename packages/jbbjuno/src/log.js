// The deploy log: one line per successful Walrus or NEAR deploy, kept in the project folder.
// It powers the receipt printed after a deploy, `jbbjuno receipts`, and `jbbjuno walrus status`.

import { join } from 'node:path';

export const LOG_FILE = join('.jbbjuno', 'deploys.jsonl');

const HOSTS = { walrus: 'Walrus Sites', near: 'NEAR web4' };

const stamp = (iso) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;

export const readLog = (io) =>
	(io.readText(join(io.cwd, LOG_FILE)) ?? '')
		.split('\n')
		.filter((line) => line.trim() !== '')
		.flatMap((line) => {
			try {
				const entry = JSON.parse(line);
				return typeof entry?.at === 'string' && entry.host in HOSTS ? [entry] : [];
			} catch {
				return [];
			}
		});

const lines = (entry) => [
	`  Item:     1 x site on ${HOSTS[entry.host]} (${entry.network})`,
	`  Folder:   ${entry.directory}`,
	...(entry.epochs !== undefined
		? [`  Stored:   ${entry.epochs} epoch${entry.epochs === '1' ? '' : 's'}`]
		: []),
	...(entry.account !== undefined ? [`  Account:  ${entry.account}`] : []),
	...(entry.site !== undefined ? [`  Site:     ${entry.site}`] : []),
	`  When:     ${stamp(entry.at)}`
];

// Writes the entry and prints the receipt. A deploy that worked is never failed by its paperwork.
export const record = ({ io, entry }) => {
	const full = { at: io.now().toISOString(), ...entry };
	let saved = true;

	try {
		io.appendText(join(io.cwd, LOG_FILE), `${JSON.stringify(full)}\n`);
	} catch {
		saved = false;
	}

	io.out(
		[
			'',
			'-------------- RECEIPT --------------',
			'  jbbjuno · thank you for shopping',
			...lines(full),
			"  Price:    whatever the tool above charged. jbbjuno's cut: $0.00",
			...(full.host === 'walrus'
				? ['  Returns:  none. Storage expires: jbbjuno walrus status knows when.']
				: ['  Returns:  none.']),
			'-------------------------------------',
			saved
				? `  Kept in ${LOG_FILE}`
				: `  I could not write ${LOG_FILE}, so this one is not on file.`
		].join('\n')
	);
};

export const receipts = async ({ io }) => {
	const log = readLog(io);

	if (log.length === 0) {
		io.out(
			`No receipts in this folder yet. They are kept in ${LOG_FILE} after a Walrus or NEAR deploy.`
		);
		return 0;
	}

	const shown = log.slice(-20);

	io.out(
		[
			`${log.length} deploy${log.length === 1 ? '' : 's'} on file${log.length > shown.length ? `, showing the last ${shown.length}` : ''}:`,
			...shown.flatMap((entry) => ['', ...lines(entry)])
		].join('\n')
	);

	return 0;
};
