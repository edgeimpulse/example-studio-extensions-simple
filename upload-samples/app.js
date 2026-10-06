// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import { connect, describeError, el, ingestionFetch, showStatus } from './studio.js';

const form = document.getElementById('upload');
const filesInput = document.getElementById('files');
const labelInput = document.getElementById('label');
const category = document.getElementById('category');
const button = form.querySelector('button');
const results = document.getElementById('results');

let conn;

async function upload(event) {
    event.preventDefault();
    const files = [...filesInput.files];
    const label = labelInput.value.trim();
    results.replaceChildren();

    if (files.length === 0 || files.length > 1000) {
        showStatus('Choose between 1 and 1000 files.');
        return;
    }
    // HTTP headers only carry ASCII text.
    if (!/^[\x20-\x7E]*$/.test(label)) {
        showStatus('Use only ASCII letters, digits, spaces, and punctuation in the label.');
        return;
    }

    button.disabled = true;
    showStatus(`Uploading ${files.length} file(s)…`);
    try {
        const body = new FormData();
        for (const file of files) body.append('data', file, file.name);
        const headers = label ? { 'x-label': label } : {};

        // POST {ingestionHost}/api/{category}/files. Leave Content-Type unset so
        // the browser adds the multipart boundary.
        const res = await ingestionFetch(conn, `/api/${category.value}/files`, { method: 'POST', headers, body });

        // The response is JSON sent as text/plain. A 200 doesn't mean every file
        // was stored, so check each one.
        const result = JSON.parse(await res.text());
        const outcomes = Array.isArray(result.files) ? result.files : [];
        outcomes.forEach((outcome, i) => {
            const name = files[i]?.name ?? `File ${i + 1}`;
            results.append(el('li', {}, outcome.success
                ? `${name}: stored as sample ${outcome.sampleId}`
                : `${name}: not stored. ${outcome.error ?? ''}`));
        });
        const stored = outcomes.filter((outcome) => outcome.success).length;
        showStatus(`Stored ${stored} of ${files.length} file(s).`);
        filesInput.value = '';
    } catch (err) {
        showStatus(describeError(err));
    } finally {
        button.disabled = false;
    }
}

try {
    conn = await connect();
    form.addEventListener('submit', upload);
    form.hidden = false;
} catch (err) {
    showStatus(describeError(err));
}
