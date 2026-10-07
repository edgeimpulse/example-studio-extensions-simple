<!-- Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries. -->
<!-- SPDX-License-Identifier: BSD-3-Clause-Clear -->

# Hello project

Connects to Studio and shows the project name, the API key's role, and any IDs Studio passed in the URL. It's the smallest example, and the starting point for the others.

![The Hello project page connected to a rock-paper-scissors project, listing the project name and ID, how it connected, and the API key role and expiry](screenshot.png)

## Register

| Field | Value |
| --- | --- |
| URL | `http://localhost:8080/` during development |
| Location (`navbarLocation`) | `project`, or any other location |
| Required API key role (`requiredApiKeyRole`) | `readonly` |
| Authentication method (`authMethod`) | `api_key_via_postmessage` |
| Visibility (`visibility`) | `project` during development |

Register it on the `impulse`, `dsp_block`, or `learn_block` location to see the extra IDs those locations pass.

## Run

```sh
node server.js
```

Open http://localhost:8080/ and paste a project API key from the **Keys** tab of the project dashboard, or open the extension from your project in Studio.

## How it works

1. `connect()` in `studio.js` gets the API key. Inside Studio, it asks Studio for the key with `postMessage`. Opened on its own, it shows the connect form. Either way it checks the hosts first, and resolves to `{ apiKey, projectId, studioHost, ingestionHost, inStudio }`.
2. `app.js` makes two Studio API calls:
   - `GET /v1/api/{projectId}` (`getProjectInfo`) for the project name
   - `GET /v1/api/projects/api-key-info` (`getCurrentApiKeyInfo`) for the key's role and expiry
3. It adds the results to the page as text, so a project name that contains HTML shows as text.

Studio's keys expire. If a call returns `401` inside Studio, the page asks you to reload it, because asking Studio again returns the same key.

## Learn more

- [Build an extension](https://docs.edgeimpulse.com/tools/extensions/build): the URL parameters, the API key, and the connect form
- [Test and deploy an extension](https://docs.edgeimpulse.com/tools/extensions/test-and-deploy)
