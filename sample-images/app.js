// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import { connect, describeError, el, showStatus, studioFetch, studioJson } from './studio.js';

const PAGE_SIZE = 10;

const gallery = document.getElementById('gallery');
const tbody = gallery.querySelector('tbody');
const previous = document.getElementById('previous');
const next = document.getElementById('next');
const range = document.getElementById('range');

let conn;
let offset = 0;
let shown = 0;
let total = 0;
let objectUrls = [];

async function showPage(newOffset) {
    previous.disabled = true;
    next.disabled = true;
    showStatus('Loading…');
    try {
        // GET /api/{projectId}/raw-data (listSamples)
        const query = new URLSearchParams({
            category: 'training',
            dataType: 'image',
            // Don't add excludeSensors=true. It makes image samples report chartType 'table'.
            limit: String(PAGE_SIZE),
            offset: String(newOffset),
        });
        const { samples, totalCount } = await studioJson(conn, `/api/${conn.projectId}/raw-data?${query}`);
        // Samples were deleted since the last page: start again from the first.
        if (samples.length === 0 && newOffset > 0) return await showPage(0);

        // Free the images of the previous page.
        objectUrls.forEach((url) => URL.revokeObjectURL(url));
        objectUrls = [];
        tbody.replaceChildren();
        [offset, shown, total] = [newOffset, samples.length, totalCount];

        if (total === 0) {
            showStatus('There are no images in the training set yet.');
            gallery.hidden = true;
            return;
        }

        await Promise.allSettled(samples.map((sample) => {
            const cell = el('td', {});
            tbody.append(el('tr', {}, cell, el('td', {}, sample.filename), el('td', {}, sample.label ?? '')));
            return showImage(sample, cell);
        }));

        range.textContent = `Images ${offset + 1}–${offset + shown} of ${total}`;
        showStatus('');
        gallery.hidden = false;
    } catch (err) {
        showStatus(describeError(err));
    } finally {
        previous.disabled = offset === 0;
        next.disabled = offset + shown >= total;
    }
}

// Images need the API key, so an <img src> can't load them directly. Fetch the
// image with the key, and show it from an object URL.
async function showImage(sample, cell) {
    if (sample.chartType !== 'image') {
        cell.textContent = 'Not an image';
        return;
    }
    try {
        // GET /api/{projectId}/raw-data/{sampleId}/image (getSampleAsImage)
        const res = await studioFetch(conn, `/api/${conn.projectId}/raw-data/${sample.id}/image`);
        const url = URL.createObjectURL(await res.blob());
        objectUrls.push(url);
        cell.append(el('img', { src: url, alt: `Sample ${sample.filename}`, height: '96' }));
    } catch (err) {
        cell.textContent = `Couldn't load the image. ${describeError(err)}`;
    }
}

previous.addEventListener('click', () => showPage(Math.max(0, offset - PAGE_SIZE)));
next.addEventListener('click', () => showPage(offset + PAGE_SIZE));

try {
    conn = await connect();
    await showPage(0);
} catch (err) {
    showStatus(describeError(err));
}
