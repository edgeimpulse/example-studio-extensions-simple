// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import { connect, context, describeError, showStatus, studioFetch, studioJson } from './studio.js';

// Shared state keys: 2 to 80 characters from A-Z, a-z, 0-9, _ and -.
const KEY = 'note';

const editor = document.getElementById('editor');
const saved = document.getElementById('saved');
const text = document.getElementById('text');
const saveButton = document.getElementById('save');
const conflict = document.getElementById('conflict');

let conn;
// The version of the note in the editor. 0 means nobody has saved one yet.
let version = 0;

function notePath() {
    return `/api/${conn.projectId}/extensions/shared-state?key=${KEY}`;
}

// GET /api/{projectId}/extensions/shared-state/list returns every key and its version.
async function latestVersion() {
    const { sharedState } = await studioJson(conn, `/api/${conn.projectId}/extensions/shared-state/list`);
    return sharedState.find((entry) => entry.key === KEY)?.version ?? 0;
}

// GET /api/{projectId}/extensions/shared-state?key=note returns the stored file,
// with its version in the x-version header.
async function load(knownVersion) {
    if (knownVersion === 0) {
        version = 0;
        show(null);
        return;
    }
    const res = await studioFetch(conn, notePath());
    const body = await res.text();
    const header = res.headers.get('x-version');
    version = header === null ? knownVersion : Number(header);
    show(version ? parseNote(body) : null);
}

// Anyone with access to the project can write the key, so check what comes back.
function parseNote(body) {
    try {
        const note = JSON.parse(body);
        if (note?.v === 1 && typeof note.text === 'string') return note;
    } catch {
        // Not JSON.
    }
    return null;
}

function show(note) {
    text.value = note?.text ?? '';
    if (note) {
        const savedAt = new Date(note.savedAt);
        saved.textContent = isNaN(savedAt) ? 'Saved.' : `Last saved ${savedAt.toLocaleString()}.`;
    } else if (version) {
        saved.textContent = "The saved note isn't in a format this page understands. Saving replaces it.";
    } else {
        saved.textContent = 'Nobody has saved a note yet.';
    }
}

// POST /api/{projectId}/extensions/shared-state?key=note, with the version this
// note is based on. If someone saved since, the server refuses with a conflict.
async function save(baseVersion) {
    saveButton.disabled = true;
    conflict.hidden = true;
    showStatus('Saving…');
    try {
        const note = { v: 1, text: text.value, savedAt: new Date().toISOString() };
        const body = new FormData();
        body.append('currentVersion', String(baseVersion));
        // Store JSON as text/plain, so it's returned as text and parsed here.
        body.append('state', new Blob([JSON.stringify(note)], { type: 'text/plain' }), 'note.json');

        const { status } = await studioJson(conn, notePath(), { method: 'POST', body });
        if (status?.type === 'success') {
            version = status.newVersion;
            show(note);
            showStatus('Saved.');
        } else if (status?.type === 'conflict') {
            showStatus('');
            conflict.hidden = false;
            document.getElementById('load-theirs').focus();
        } else {
            throw new Error('Shared state sent an unexpected response.');
        }
    } catch (err) {
        showStatus(describeError(err));
    } finally {
        saveButton.disabled = false;
    }
}

editor.addEventListener('submit', (event) => {
    event.preventDefault();
    save(version);
});

// Keeping the other person's note is the default.
document.getElementById('load-theirs').addEventListener('click', async () => {
    conflict.hidden = true;
    showStatus('Loading…');
    try {
        await load(await latestVersion());
        showStatus('');
    } catch (err) {
        showStatus(describeError(err));
    }
});

document.getElementById('overwrite').addEventListener('click', async () => {
    try {
        await save(await latestVersion());
    } catch (err) {
        showStatus(describeError(err));
    }
});

try {
    conn = await connect();
    if (!conn.inStudio) {
        // Shared state refuses keys from the project dashboard.
        showStatus('Shared state only works with the API key that Studio gives the extension. Open this page from Studio.');
    } else {
        showStatus('Loading…');
        // The sharedState URL parameter holds each key's version, so the
        // list request is only needed when it's missing.
        await load(context.sharedState ? Number(context.sharedState[KEY]) || 0 : await latestVersion());
        showStatus('');
        editor.hidden = false;
    }
} catch (err) {
    showStatus(describeError(err));
}
