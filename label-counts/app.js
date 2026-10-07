// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import { connect, describeError, el, showStatus, studioJson } from './studio.js';

const MIN_SAMPLES = 20;

const table = document.getElementById('counts');
const summary = document.getElementById('summary');

try {
    const conn = await connect();
    showStatus('Loading labels…');

    // GET /api/{projectId} (getProjectInfo) lists the labels in each category.
    const info = await studioJson(conn, `/api/${conn.projectId}`);
    const labels = info.dataSummaryPerCategory?.training?.labels ?? [];

    if (labels.length === 0) {
        showStatus('There are no labeled training samples yet. Add some on the Data acquisition page.');
    } else {
        const rows = [];
        for (const [i, label] of labels.entries()) {
            showStatus(`Counting samples for label ${i + 1} of ${labels.length}…`);
            // GET /api/{projectId}/raw-data/count (countSamples). `labels` is a JSON array.
            const query = new URLSearchParams({ category: 'training', labels: JSON.stringify([label]) });
            const { count } = await studioJson(conn, `/api/${conn.projectId}/raw-data/count?${query}`);
            rows.push({ label, count });
        }

        rows.sort((a, b) => a.count - b.count || a.label.localeCompare(b.label));
        for (const { label, count } of rows) {
            table.tBodies[0].append(el('tr', {},
                el('td', {}, label),
                el('td', {}, String(count)),
                el('td', {}, count < MIN_SAMPLES ? `Fewer than ${MIN_SAMPLES}` : '')));
        }

        const few = rows.filter((row) => row.count < MIN_SAMPLES).length;
        summary.textContent = `${few} of ${rows.length} labels have fewer than ${MIN_SAMPLES} training samples.`;
        showStatus('');
        table.hidden = false;
        summary.hidden = false;
    }
} catch (err) {
    showStatus(describeError(err));
}
