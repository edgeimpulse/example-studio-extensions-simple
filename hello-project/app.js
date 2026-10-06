// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import { connect, context, describeError, el, showStatus, studioJson } from './studio.js';

const details = document.getElementById('details');

function addRow(name, value) {
    details.append(el('dt', {}, name), el('dd', {}, String(value)));
}

try {
    const conn = await connect();
    showStatus('Loading…');

    // GET /api/{projectId} (getProjectInfo) and GET /api/projects/api-key-info (getCurrentApiKeyInfo)
    const [info, key] = await Promise.all([
        studioJson(conn, `/api/${conn.projectId}`),
        studioJson(conn, '/api/projects/api-key-info'),
    ]);

    addRow('Project', info.project.name);
    addRow('Project ID', conn.projectId);
    addRow('Connected', conn.inStudio ? 'From Studio' : 'With an API key from the connect form');
    addRow('API key role', key.role);
    addRow('API key expires', key.expires ? new Date(key.expires).toLocaleString() : 'Never');
    for (const name of ['impulseId', 'dspId', 'learnId']) {
        if (context[name] !== undefined) addRow(name, context[name]);
    }

    showStatus('');
    details.hidden = false;
} catch (err) {
    showStatus(describeError(err));
}
