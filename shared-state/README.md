<!-- Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries. -->
<!-- SPDX-License-Identifier: BSD-3-Clause-Clear -->

# Shared state

A note that everyone who opens the extension in the project can read and edit. It's saved in the extension's shared state, so it's the same in every browser.

![The team note page inside Studio, with an empty Note text box, a message that nobody has saved a note yet, and a Save button](screenshot.png)

## Register

| Field | Value |
| --- | --- |
| URL | `http://localhost:8080/` during development |
| Location (`navbarLocation`) | `project` |
| Required API key role (`requiredApiKeyRole`) | `readonly` |
| Authentication method (`authMethod`) | `api_key_via_postmessage` |
| Visibility (`visibility`) | `project` during development |

Every role can use shared state, so a read-only extension can still save.

## Run

```sh
node server.js
```

Then open the extension from your project in Studio. Shared state only accepts the key Studio issues to the extension. Opened on its own with a key from the project dashboard, the page connects and then says it needs Studio.

To see a conflict, open the extension in two browser tabs, save in one, then save in the other.

## How it works

The note is stored under the key `note` as JSON, `{ "v": 1, "text": "…", "savedAt": "…" }`, with the content type `text/plain`. The `v` field lets a later version of the page recognize notes saved by this one.

1. The `sharedState` URL parameter holds the version of every key, such as `{"note":3}`. If `note` isn't there, nobody has saved one yet, and the page skips the request. If the parameter is missing, the page asks `GET /v1/api/{projectId}/extensions/shared-state/list` instead.
2. `GET /v1/api/{projectId}/extensions/shared-state?key=note` returns the note, and its version in the `x-version` header. Anyone in the project can write the key, so the page checks the note's shape before using it.
3. Saving sends `POST /v1/api/{projectId}/extensions/shared-state?key=note` with multipart form data: `currentVersion`, the version the note in the editor is based on, and the note as a file named `state`. The response is `{ status: { type: 'success', newVersion } }`, or `{ status: { type: 'conflict' } }` if someone saved in between.
4. On a conflict, the page asks whether to load the other person's note (the default) or overwrite it. Overwriting reads the latest version from the list and saves again. Studio's sandbox blocks `confirm()`, so the question is on the page.

The page doesn't poll for changes. To keep several open copies in sync, poll the list endpoint while the page is visible.

## Learn more

- [Shared state](https://docs.edgeimpulse.com/tools/extensions/shared-state): keys, versions, conflicts, and caching
