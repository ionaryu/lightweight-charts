#!/usr/bin/env node

/**
 * Publishes this fork of Lightweight Charts to npm under the maintainer's scope.
 *
 * The repository keeps the upstream package name because the workspace and the
 * source self-imports resolve `lightweight-charts` by name. This script
 * assembles a publishable package in a temporary directory under the scoped
 * fork name instead of renaming anything in the tree, so the published tarball
 * carries the fork's name, repository, and NOTICE while the workspace keeps
 * resolving the upstream name.
 *
 * Verification reads the tarball `npm pack` produces rather than the shape of
 * its JSON report, which differs between npm releases. The verified tarball is
 * what gets published.
 *
 * The repository URL must match this repository exactly: npm checks it when a
 * trusted publisher (OIDC) publishes from GitHub Actions.
 *
 * Usage: node scripts/publish-fork.mjs [--dry-run] [--stage]
 */

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCOPE_NAME = '@ionaryu/lightweight-charts';
const FORK_URL = 'https://github.com/ionaryu/lightweight-charts';
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const dryRun = process.argv.includes('--dry-run');
/** `stage` submits the version for approval instead of publishing it directly. */
const stage = process.argv.includes('--stage');

/** Build outputs the published package references; a stale or missing `dist` must fail loud. */
const REQUIRED_BUILDS = [
	'dist/lightweight-charts.production.mjs',
	'dist/lightweight-charts.development.mjs',
	'dist/lightweight-charts.standalone.production.js',
	'dist/lightweight-charts.standalone.production.mjs',
	'dist/lightweight-charts.standalone.development.js',
	'dist/lightweight-charts.standalone.development.mjs',
	'dist/typings.d.ts',
];

/** Files npm does not add on its own; NOTICE carries the attribution the Apache-2.0 license requires. */
const REQUIRED_FILES = ['README.md', 'LICENSE', 'NOTICE'];

/**
 * The npm executable on PATH: the one CI installs for trusted publishing, and
 * the one the developer logged in with. Windows resolves `npm` to a `.cmd`
 * wrapper, which needs a shell.
 *
 * @returns {{ command: string, shell: boolean }} the executable and whether it runs through a shell
 */
function npmCommand() {
	return process.platform === 'win32'
		? { command: 'npm.cmd', shell: true }
		: { command: 'npm', shell: false };
}

const source = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

const missingBuilds = REQUIRED_BUILDS.filter(file => !existsSync(join(ROOT, file)));
if (missingBuilds.length !== 0) {
	console.error(`Missing build output:\n  ${missingBuilds.join('\n  ')}`);
	console.error('\nRun `pnpm build:release` before publishing.');
	process.exit(1);
}

const staging = mkdtempSync(join(tmpdir(), 'lwc-fork-publish-'));
const npm = npmCommand();

try {
	cpSync(join(ROOT, 'dist'), join(staging, 'dist'), { recursive: true });
	for (const file of REQUIRED_FILES) {
		cpSync(join(ROOT, file), join(staging, file));
	}

	const published = {
		name: SCOPE_NAME,
		version: source.version,
		description: source.description,
		author: source.author,
		license: source.license,
		homepage: `${FORK_URL}#readme`,
		bugs: { url: `${FORK_URL}/issues` },
		repository: { type: 'git', url: `git+${FORK_URL}.git` },
		type: source.type,
		main: source.main,
		module: source.module,
		typings: source.typings,
		exports: source.exports,
		files: ['dist/**', 'NOTICE'],
		keywords: source.keywords,
		engines: source.engines,
		dependencies: source.dependencies,
		publishConfig: { access: 'public' },
	};

	writeFileSync(join(staging, 'package.json'), `${JSON.stringify(published, null, 2)}\n`, 'utf8');

	const packOutput = execFileSync(npm.command, ['pack', '--json', '--ignore-scripts'], {
		cwd: staging,
		encoding: 'utf8',
		shell: npm.shell,
	});
	const parsed = JSON.parse(packOutput);
	const reported = Array.isArray(parsed)
		? parsed[0]
		: (Array.isArray(parsed?.packages) ? parsed.packages[0] : Object.values(parsed ?? {})[0]);
	const filename = reported?.filename;
	if (typeof filename !== 'string') {
		console.error(`Unexpected \`npm pack --json\` output:\n${packOutput}`);
		process.exit(1);
	}

	const tarball = join(staging, filename);
	const entries = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' })
		.split('\n')
		.map(line => line.trim().replace(/^package\//, ''))
		.filter(line => line.length !== 0);

	console.log(`package: ${published.name}@${published.version}`);
	console.log(`files: ${entries.length}, tarball: ${statSync(tarball).size} bytes`);
	for (const entry of entries) {
		console.log(`  ${entry}`);
	}

	const absent = ['package.json', ...REQUIRED_FILES].filter(file => !entries.includes(file));
	if (absent.length !== 0) {
		console.error(`Missing from the tarball: ${absent.join(', ')}`);
		process.exit(1);
	}

	if (dryRun) {
		console.log('\nDry run: the tarball above was not published.');
		process.exit(0);
	}

	if (stage) {
		console.log('\nStaging the version for approval...');
		execFileSync(npm.command, ['stage', 'publish'], { cwd: staging, stdio: 'inherit', shell: npm.shell });
	} else {
		console.log('\nPublishing to npm...');
		execFileSync(npm.command, ['publish', tarball, '--access', 'public'], { cwd: staging, stdio: 'inherit', shell: npm.shell });
	}
} finally {
	rmSync(staging, { recursive: true, force: true });
}
