// Finds the built site to upload, shared by the non-Juno hosts (walrus, near).

import { join, resolve } from 'node:path';

const BUILD_DIRS = ['build', 'dist', 'out', '_site', 'public'];

export const NO_SITE =
	'I could not find a built site here (no index.html in build, dist, out, _site or public).\nBuild your site first, or name the folder.';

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

// Returns the folder, or null when there is none.
export const findDirectory = ({ given, io }) => {
	if (given !== undefined) {
		return io.isDirectory(resolve(io.cwd, given)) ? given : null;
	}

	return (
		[junoSource(io), ...BUILD_DIRS].find(
			(dir) => dir !== null && io.isFile(resolve(io.cwd, dir, 'index.html'))
		) ?? null
	);
};
