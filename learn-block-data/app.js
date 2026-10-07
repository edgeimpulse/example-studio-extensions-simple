// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import { connect, context, describeError, el, missingParams, showStatus, studioFetch, studioJson } from './studio.js';

const MAX_TEXT_LENGTH = 100000;
const TEXT_TYPES = /^text\/|json|csv|xml|yaml/;

const list = document.getElementById('files');
const viewer = document.getElementById('viewer');
const fileName = document.getElementById('file-name');
const content = document.getElementById('file-content');

let conn;
let objectUrl;

function customDataPath(rest) {
    return `/api/${conn.projectId}/learn-data/${context.learnId}/custom-data/${rest}`;
}

async function openFile(file) {
    showStatus(`Loading ${file.path}…`);
    try {
        // GET /api/{projectId}/learn-data/{learnId}/custom-data/read (readLearnBlockCustomDataFile)
        const res = await studioFetch(conn, customDataPath(`read?path=${encodeURIComponent(file.path)}`));
        const blob = await res.blob();

        if (objectUrl) URL.revokeObjectURL(objectUrl);
        objectUrl = undefined;
        fileName.textContent = file.path;

        if (file.mimeType.startsWith('image/')) {
            objectUrl = URL.createObjectURL(blob);
            content.replaceChildren(el('img', { src: objectUrl, alt: file.path }));
        } else if (TEXT_TYPES.test(file.mimeType)) {
            const text = await blob.text();
            content.replaceChildren(el('pre', {}, text.slice(0, MAX_TEXT_LENGTH)));
            if (text.length > MAX_TEXT_LENGTH) {
                content.append(el('p', {}, `Showing the first ${MAX_TEXT_LENGTH} characters.`));
            }
        } else {
            content.replaceChildren(el('p', {}, `Binary file, ${blob.size} bytes.`));
        }
        viewer.hidden = false;
        showStatus('');
    } catch (err) {
        showStatus(describeError(err));
    }
}

if (missingParams('learnId').length) {
    showStatus('Open this extension from a learning block in Studio. Outside Studio, add ?learnId=<id> to the URL.');
} else {
    try {
        conn = await connect();
        showStatus('Loading…');

        // GET /api/{projectId}/learn-data/{learnId}/custom-data/list (listLearnBlockCustomDataFiles)
        const { files } = await studioJson(conn, customDataPath('list'));
        if (files.length === 0) {
            showStatus('There are no files yet. Train this learning block with a script that writes to /home/custom_data.');
        } else {
            for (const file of files) {
                const button = el('button', { type: 'button' }, file.path);
                button.addEventListener('click', () => openFile(file));
                list.append(el('li', {}, button, ` ${file.mimeType}, ${file.size} bytes`));
            }
            showStatus('');
        }
    } catch (err) {
        showStatus(describeError(err));
    }
}
