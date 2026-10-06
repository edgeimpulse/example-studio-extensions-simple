// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

/*
 * studio.js: connects a web page to Edge Impulse Studio. Plain JavaScript,
 * no dependencies. Every example has the same copy of this file.
 *
 *   const conn = await connect();
 *   // conn: { apiKey, projectId, studioHost, ingestionHost, inStudio }
 *   const { count } = await studioJson(conn, `/api/${conn.projectId}/raw-data/count?category=training`);
 *
 * Inside Studio, the API key arrives over postMessage. Opened on its own, the
 * page shows a form that asks for a project API key instead.
 *
 * The API key is a credential. Keep it in memory: never store it, log it, or
 * put it in a URL.
 */

const DEFAULT_STUDIO_HOST = 'https://studio.edgeimpulse.com';
const DEFAULT_INGESTION_HOST = 'https://ingestion.edgeimpulse.com';

// Other exact origins you trust with the API key, such as a private Studio
// deployment: ['https://studio.example.com']. No wildcards.
const TRUSTED_ORIGINS = [];

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]']);

// Studio adds the context to the URL. Read it once, when the page loads.
const params = new URLSearchParams(window.location.search);

export const context = {
    keyViaPostMessage: params.get('apiKey') === '__POSTMESSAGE__',
    projectId: positiveInt(params.get('projectId')),
    impulseId: positiveInt(params.get('impulseId')),
    dspId: positiveInt(params.get('dspId')),
    learnId: positiveInt(params.get('learnId')),
    studioHost: params.get('studioHost') || undefined,
    ingestionHost: params.get('ingestionHost') || undefined,
    // { key: version } for this extension's shared state, or null if unknown
    sharedState: parseJsonObject(params.get('sharedState')),
};

const inStudio = context.keyViaPostMessage && window.parent !== window;

/**
 * Gets the API key from Studio, or from the connect form when the page is
 * opened on its own. Resolves to { apiKey, projectId, studioHost,
 * ingestionHost, inStudio }.
 */
export async function connect() {
    const conn = inStudio ? await connectToStudio() : await connectWithForm();
    showStatus('');
    return conn;
}

/** Calls the Studio API. `path` is a path from the OpenAPI spec, such as `/api/${projectId}/raw-data`. */
export function studioFetch(conn, path, init) {
    return send(conn, conn.studioHost + '/v1', path, init);
}

/** Calls the Studio API and returns the parsed JSON body. */
export async function studioJson(conn, path, init) {
    const body = await (await studioFetch(conn, path, init)).json();
    if (body.success === false) throw new Error(body.error || 'The Studio API returned an error.');
    return body;
}

/** Calls the ingestion API, such as `/api/training/files`. */
export function ingestionFetch(conn, path, init) {
    return send(conn, conn.ingestionHost, path, init);
}

/** Turns an error into a message for the page. */
export function describeError(err) {
    if (err?.status === 401) {
        return inStudio
            ? 'The API key expired or was revoked. Reload the page in Studio.'
            : 'The API key was not accepted. Check it on the Keys tab of the project dashboard.';
    }
    if (err?.status === 403) {
        return `The API key's role, or the project's plan, doesn't allow this. ${err.message}`;
    }
    return err?.message ?? String(err);
}

/** Names of the URL parameters this page needs but didn't get, such as ['learnId']. */
export function missingParams(...names) {
    return names.filter((name) => context[name] === undefined);
}

/** Shows a message in the element with id="status", or hides it when the message is empty. */
export function showStatus(message) {
    const status = document.getElementById('status');
    if (!status) return;
    status.textContent = message;
    status.hidden = !message;
}

/**
 * Creates an element. Children are added as text or elements, never parsed as
 * HTML, so it's safe for sample names, labels, and anything else from the API.
 */
export function el(tag, attributes = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    node.append(...children);
    return node;
}

async function connectToStudio() {
    // Check the hosts before asking for the key: the key is sent to both.
    const conn = {
        studioHost: trustedOrigin(context.studioHost || DEFAULT_STUDIO_HOST, 'Studio host'),
        ingestionHost: trustedOrigin(context.ingestionHost || DEFAULT_INGESTION_HOST, 'Ingestion host'),
        inStudio: true,
    };
    showStatus('Waiting for Studio…');
    conn.apiKey = await requestApiKey(conn.studioHost);
    conn.projectId = context.projectId ?? (await studioJson(conn, '/api/projects/api-key-info')).projectId;
    reportHeight(conn.studioHost);
    return conn;
}

function trustedOrigin(url, label) {
    let u;
    try {
        u = new URL(url);
    } catch {
        throw new Error(`${label} is not a valid URL.`);
    }
    if (u.username || u.password) throw new Error(`${label} must not contain a user name or password.`);

    const edgeImpulse = u.protocol === 'https:' &&
        (u.hostname === 'edgeimpulse.com' || u.hostname.endsWith('.edgeimpulse.com'));
    // Loopback hosts are for development, so only while this page is on loopback too.
    const localDev = LOOPBACK.has(u.hostname) && LOOPBACK.has(window.location.hostname);
    if (!edgeImpulse && !localDev && !TRUSTED_ORIGINS.includes(u.origin)) {
        throw new Error(`${label} ${u.origin} isn't trusted, so the API key won't be sent there.`);
    }
    return u.origin;
}

function requestApiKey(studioOrigin, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
            window.removeEventListener('message', onMessage);
            reject(new Error('Studio did not send an API key. Reload the page in Studio.'));
        }, timeoutMs);

        function onMessage(event) {
            // Accept the key only from the Studio page that frames this one.
            if (event.source !== window.parent || event.origin !== studioOrigin) return;
            if (event.data?.type !== 'set_api_key' || typeof event.data.apiKey !== 'string') return;
            clearTimeout(timer);
            window.removeEventListener('message', onMessage);
            if (event.data.apiKey.startsWith('ei_')) resolve(event.data.apiKey);
            else reject(new Error('Studio sent an API key in an unexpected format.'));
        }

        window.addEventListener('message', onMessage);
        window.parent.postMessage({ type: 'REQUEST_API_KEY' }, studioOrigin);
    });
}

function connectWithForm() {
    if (context.keyViaPostMessage) showStatus('This page expects to run inside Edge Impulse Studio.');

    return new Promise((resolve) => {
        const keyInput = el('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'ei_…' });
        const studioInput = el('input', { type: 'url', autocomplete: 'off', placeholder: DEFAULT_STUDIO_HOST });
        const ingestionInput = el('input', { type: 'url', autocomplete: 'off', placeholder: DEFAULT_INGESTION_HOST });

        // A host in the URL wins, so only ask for the ones that are missing.
        const advanced = el('details', {}, el('summary', {}, 'Advanced'));
        if (!context.studioHost) advanced.append(field('Studio host', studioInput));
        if (!context.ingestionHost) advanced.append(field('Ingestion host', ingestionInput));
        advanced.append(el('p', {}, 'Leave blank to use the public Edge Impulse hosts.'));

        const error = el('p', { role: 'alert' });
        const button = el('button', { type: 'submit' }, 'Connect');
        const form = el('form', { autocomplete: 'off', novalidate: '' },
            el('p', {}, 'Open this page from your project in Edge Impulse Studio, or connect with a project ' +
                'API key from the Keys tab of the project dashboard. The key is kept in memory only.'),
            field('Project API key', keyInput));
        if (!context.studioHost || !context.ingestionHost) form.append(advanced);
        form.append(error, button);

        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            error.textContent = '';
            button.disabled = true;
            try {
                const apiKey = keyInput.value.trim();
                if (!/^ei_[A-Za-z0-9]+$/.test(apiKey)) throw new Error('Enter a project API key that starts with ei_.');
                const conn = {
                    apiKey,
                    studioHost: trustedOrigin(context.studioHost || studioInput.value.trim() || DEFAULT_STUDIO_HOST, 'Studio host'),
                    ingestionHost: trustedOrigin(context.ingestionHost || ingestionInput.value.trim() || DEFAULT_INGESTION_HOST, 'Ingestion host'),
                    inStudio: false,
                };
                // Checks the key and finds its project, so there's no project ID to ask for.
                const info = await studioJson(conn, '/api/projects/api-key-info');
                conn.projectId = context.projectId ?? info.projectId;
                keyInput.value = '';
                form.remove();
                resolve(conn);
            } catch (err) {
                error.textContent = describeError(err);
                if (/host/i.test(error.textContent)) advanced.open = true;
            } finally {
                button.disabled = false;
            }
        });

        (document.querySelector('main') ?? document.body).append(form);
        keyInput.focus();
    });
}

function field(label, input) {
    return el('p', {}, el('label', {}, label, el('br'), input));
}

// Tells Studio the page height whenever it changes, so the frame fits the content.
function reportHeight(studioOrigin) {
    let last = 0;
    new ResizeObserver(() => {
        // <html> is as tall as the content, whatever the height of the frame.
        const height = Math.ceil(document.documentElement.getBoundingClientRect().height);
        if (height === last) return;
        last = height;
        window.parent.postMessage({ type: 'IFRAME_HEIGHT', height }, studioOrigin);
    }).observe(document.documentElement);
}

async function send(conn, base, path, init = {}) {
    if (!path.startsWith('/api/')) throw new Error(`API paths start with /api/, not ${path}`);
    const headers = new Headers(init.headers);
    headers.set('x-api-key', conn.apiKey);
    const res = await fetch(base + path, { ...init, headers });
    if (!res.ok) {
        const err = new Error(`${new URL(base).host} returned ${res.status}: ${await errorText(res)}`);
        err.status = res.status;
        throw err;
    }
    return res;
}

async function errorText(res) {
    const text = await res.text().catch(() => '');
    let message = text;
    try {
        message = JSON.parse(text).error || text;
    } catch {
        // Not JSON, so use the text as it is.
    }
    return String(message).slice(0, 300) || res.statusText;
}

function positiveInt(text) {
    const n = Number(text);
    return text && Number.isSafeInteger(n) && n > 0 ? n : undefined;
}

function parseJsonObject(text) {
    try {
        const value = JSON.parse(text);
        return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
    } catch {
        return null;
    }
}
