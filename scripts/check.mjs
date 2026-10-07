#!/usr/bin/env node

// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

// Checks the examples: required files, screenshots, identical shared modules,
// license headers, valid JavaScript, and none of the patterns the examples
// must avoid.
//
//   node scripts/check.mjs

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const REQUIRED = ['index.html', 'app.js', 'studio.js', 'server.js', 'README.md', 'screenshot.png'];
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const SHARED = ['studio.js', 'server.js'];
const CANONICAL = 'hello-project';
const HEADER = [
    'Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.',
    'SPDX-License-Identifier: BSD-3-Clause-Clear',
];

const FORBIDDEN = [
    [/<script[^>]*\ssrc=["']?(https?:)?\/\//i, 'loads a script from another host'],
    [/<link[^>]*\shref=["']?(https?:)?\/\//i, 'loads a stylesheet or other resource from another host'],
    [/@import/, 'imports CSS'],
    [/\bimport\s[^;]*from\s+["'](?!\.\/)/, 'imports a module that is not a local file'],
    [/edge-impulse-api|edgeimpulse\.com\/(assets|.*\.css)/i, 'uses Edge Impulse bindings or assets'],
    [/\.(innerHTML|outerHTML)\b|insertAdjacentHTML|document\.write/, 'parses HTML from a string'],
    [/\beval\(|new Function\(/, 'evaluates code from a string'],
    [/localStorage|sessionStorage|document\.cookie/, 'stores data in the browser'],
    [/postMessage\([^)]*["']\*["']/, "posts a message to '*'"],
    [/setHeader\(\s*['"]X-Frame-Options/i, 'sends X-Frame-Options'],
    [/ei_[0-9a-f]{16,}/, 'contains what looks like an API key'],
];

const errors = [];
const fail = (file, message) => errors.push(`${relative(ROOT, file)}: ${message}`);

const examples = readdirSync(ROOT).filter((name) =>
    !name.startsWith('.') && statSync(join(ROOT, name)).isDirectory() && existsSync(join(ROOT, name, 'index.html')));

if (!examples.includes(CANONICAL)) fail(ROOT, `${CANONICAL} is missing`);

const rootReadme = readFileSync(join(ROOT, 'README.md'), 'utf8');

for (const name of examples) {
    const dir = join(ROOT, name);
    for (const file of REQUIRED) {
        if (!existsSync(join(dir, file))) fail(dir, `${file} is missing`);
    }
    for (const file of SHARED) {
        const copy = join(dir, file);
        if (name !== CANONICAL && existsSync(copy) &&
            readFileSync(copy, 'utf8') !== readFileSync(join(ROOT, CANONICAL, file), 'utf8')) {
            fail(copy, `differs from ${CANONICAL}/${file}. Copy it unchanged.`);
        }
    }
    const screenshot = join(dir, 'screenshot.png');
    if (existsSync(screenshot) && !readFileSync(screenshot).subarray(0, 8).equals(PNG_SIGNATURE)) {
        fail(screenshot, 'is not a PNG file');
    }
    const readme = join(dir, 'README.md');
    if (existsSync(readme) && !/!\[[^\]\s][^\]]*\]\(screenshot\.png\)/.test(readFileSync(readme, 'utf8'))) {
        fail(readme, "doesn't show screenshot.png with alt text, as ![What it shows](screenshot.png)");
    }
    if (!rootReadme.includes(`(${name}/)`)) fail(join(ROOT, 'README.md'), `doesn't link to ${name}/`);
}

function walk(dir) {
    return readdirSync(dir).flatMap((name) => {
        if (name === '.git') return [];
        const path = join(dir, name);
        return statSync(path).isDirectory() ? walk(path) : [path];
    });
}

for (const file of walk(ROOT)) {
    const rel = relative(ROOT, file);
    if (/(^|\/)(package\.json|package-lock\.json|node_modules)(\/|$)/.test(rel)) {
        fail(file, 'the examples have no dependencies, so there is no package.json or node_modules');
    }
    if (/\.(html|js|mjs|md|yml)$/.test(file)) {
        const head = readFileSync(file, 'utf8').split('\n', 6).join('\n');
        if (!HEADER.every((line) => head.includes(line))) {
            fail(file, `doesn't start with the license header: ${HEADER.join(' ')}`);
        }
    }
    if (!/\.(html|js|mjs)$/.test(file) || rel === 'scripts/check.mjs') continue;

    const text = readFileSync(file, 'utf8');
    for (const [pattern, message] of FORBIDDEN) {
        if (pattern.test(text)) fail(file, message);
    }
    if (file.endsWith('.js')) {
        // Without a package.json, Node before 22 reads every .js file as CommonJS,
        // so check the browser modules as ES modules.
        const isModule = /^\s*(import|export)\b/m.test(text);
        const result = isModule
            ? spawnSync(process.execPath, ['--input-type=module', '--check'], { input: text, encoding: 'utf8' })
            : spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
        if (result.status !== 0) fail(file, result.stderr.trim());
    }
}

if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
}
console.log(`Checked ${examples.length} examples: ${examples.join(', ')}`);
