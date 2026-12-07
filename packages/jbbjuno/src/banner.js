// The wordmark shown by `jbbjuno` and `jbbjuno help`. Never printed by a command that does work,
// so scripts and logs stay clean.
//
// Letters: FIGlet font "ANSI Shadow". It needs a UTF-8 terminal at least 62 columns wide;
// anywhere else the one-line version is used.

export const WORDMARK_WIDTH = 60;

const WORDMARK = [
	'     ██╗██████╗ ██████╗      ██╗██╗   ██╗███╗   ██╗ ██████╗',
	'     ██║██╔══██╗██╔══██╗     ██║██║   ██║████╗  ██║██╔═══██╗',
	'     ██║██████╔╝██████╔╝     ██║██║   ██║██╔██╗ ██║██║   ██║',
	'██   ██║██╔══██╗██╔══██╗██   ██║██║   ██║██║╚██╗██║██║   ██║',
	'╚█████╔╝██████╔╝██████╔╝╚█████╔╝╚██████╔╝██║ ╚████║╚██████╔╝',
	' ╚════╝ ╚═════╝ ╚═════╝  ╚════╝  ╚═════╝ ╚═╝  ╚═══╝ ╚═════╝'
];

const TAGLINE = 'same engine. new sticker. $0.00';
const PLAIN = 'jbbjuno · same engine, new sticker · $0.00';

const YELLOW = '\x1b[33m';
const RESET = '\x1b[0m';

// io.unicode: the terminal can draw box characters. io.color: it wants colour. io.columns: width.
export const banner = (io) => {
	if (io.unicode !== true || (io.columns ?? 0) < WORDMARK_WIDTH + 2) {
		return PLAIN;
	}

	const art = WORDMARK.map((line) => ` ${line}`).join('\n');
	const pad = ' '.repeat(Math.max(0, Math.floor((WORDMARK_WIDTH - TAGLINE.length) / 2)) + 1);

	return `${io.color === true ? `${YELLOW}${art}${RESET}` : art}\n${pad}${TAGLINE}`;
};
