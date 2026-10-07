<!-- Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries. -->
<!-- SPDX-License-Identifier: BSD-3-Clause-Clear -->

# Instructions for AI coding agents

This repository holds small, self-contained examples of Edge Impulse Studio extensions for the Edge Impulse documentation. Someone should be able to read an example in a few minutes and copy it as a starting point.

## Use the skill

Build and review examples with the `ei-build-studio-extensions` Agent Skill:

```sh
npx skills add edgeimpulse/agent-tools --skill ei-build-studio-extensions
```

Follow its Studio contract, security rules, states, and review checklist. Don't copy the skill's helper module, starter app, or dev server into this repository: the examples here share `studio.js` and `server.js` from `hello-project` instead.

## Rules for examples

1. **One folder per example,** named in lowercase kebab-case after what it shows, with `index.html`, `app.js`, `studio.js`, `server.js`, `README.md`, and `screenshot.png`.
2. **Copy `studio.js` and `server.js` from `hello-project` unchanged.** To fix one of them, change the copy in `hello-project`, then copy it into every example.
3. **No dependencies.** No `package.json`, npm packages, CDNs, frameworks, bundlers, or build step. Plain HTML and ES modules that run in current browsers as they are.
4. **Nothing from Edge Impulse except the APIs.** No API bindings (`edge-impulse-api`), Studio CSS, design system, fonts, icons, or images.
5. **No styling.** Use plain HTML elements and attributes, such as `table`, `dl`, `details`, `hidden`, and `height` on images.
6. **Show one feature,** and keep `app.js` short. Leave out anything the feature doesn't need.
7. **Check every API call against the reference.** Look up each endpoint, parameter, and response field in the [OpenAPI spec](https://studio.edgeimpulse.com/openapi.yml) before writing the call, and name the endpoint and its `operationId` in a comment next to it. Shared state endpoints aren't in the spec yet, so take them from the [shared state docs](https://docs.edgeimpulse.com/tools/extensions/shared-state). Ingestion endpoints are in the [ingestion API docs](https://docs.edgeimpulse.com/apis/ingestion).
8. **Call the APIs through `studio.js`** (`studioFetch`, `studioJson`, `ingestionFetch`). Never put the API key in a URL, in storage, in a log, or on the page.
9. **Render API data as text,** with `el()` or `textContent`. Never `innerHTML` or anything else that parses HTML.
10. **Request the least role:** `readonly`, unless the example adds data (`ingestiononly`) or changes the project.
11. **Handle every state:** loading, empty, errors (`describeError()`), missing URL parameters (`missingParams()`), and running outside Studio when a feature needs the key Studio issues, such as shared state.
12. **Work inside Studio's sandbox.** It blocks `alert()`, `confirm()`, `prompt()`, downloads, top-level navigation, and features such as the camera, microphone, and clipboard writes, so ask questions and show results on the page.
13. **Write the README** in the same form as the other examples: what it shows, a screenshot, the registration values, how to run it, the API calls it makes, and links to the docs.
14. **Add a screenshot** as `screenshot.png`, shown under the README's first paragraph with alt text that describes it. Capture only the extension's frame, at 720 CSS pixels wide and 2x scale, with a 1 px `#d0d7de` border, while it shows the result of the feature. Connect it to a real project, not mock or made-up data, and make sure no API key or email address is visible. Afterwards, remove anything the screenshot added to the project, such as uploaded samples.
15. **Add the example** to the table in the root `README.md`.
16. **Start every file with the license header,** in a comment, as the other files do: `Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.` and `SPDX-License-Identifier: BSD-3-Clause-Clear`. Don't copy in code from other projects. Third-party code needs an open source review, and has to be listed with its license in `NOTICE`.
17. **Check it.** Run `node scripts/check.mjs` and fix everything it reports. Then test the example on its own with a project API key, and inside Studio as a development extension.
