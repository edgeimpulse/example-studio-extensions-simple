<!-- Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries. -->
<!-- SPDX-License-Identifier: BSD-3-Clause-Clear -->

# Upload samples

Adds files to the project's dataset with the ingestion API, and shows which files were stored.

![The upload form after uploading four images to the testing set, with the sample ID each file was stored as](screenshot.png)

## Register

| Field | Value |
| --- | --- |
| URL | `http://localhost:8080/` during development |
| Location (`navbarLocation`) | `data_acquisition` |
| Required API key role (`requiredApiKeyRole`) | `ingestiononly` |
| Authentication method (`authMethod`) | `api_key_via_postmessage` |
| Visibility (`visibility`) | `project` during development |

Uploading needs a role that can add data: **Ingestion**, **Ingestion + deployment**, or **Admin (full access)**.

## Run

```sh
node server.js
```

Open http://localhost:8080/ and paste a project API key with one of those roles, or open the extension from your project in Studio. Pick files of a [supported type](https://docs.edgeimpulse.com/apis/ingestion#supported-file-types), such as WAV, JPG, PNG, CSV, JSON, or CBOR, and check the new samples on the **Data acquisition** page.

## How it works

`POST {ingestionHost}/api/{category}/files` with multipart form data, one `data` entry per file:

- `category` is `training`, `testing`, or `split`, which divides the files between the sets using the project's split percentages. The ingestion API also has `validation`, if the project has an explicit validation set, and `post-processing`.
- The `x-label` header sets the label of every file. Without it, the ingestion API takes the label from the start of each file name, such as `idle` from `idle.01.wav`. Header values must be ASCII, so the page checks the label first. In an object detection project, an image's label comes from its bounding boxes, so uploaded images have no label (`-`) until you draw boxes.
- The page doesn't set `Content-Type`, so the browser adds the multipart boundary.
- The response is JSON sent as `text/plain`. A `200` doesn't mean every file was stored, so the page checks `success` for each entry in `files`.

A request takes up to 1000 files of up to 100 MB each.

## Learn more

- [Upload data](https://docs.edgeimpulse.com/tools/extensions/api-access#upload-data)
- [Ingestion API reference](https://docs.edgeimpulse.com/apis/ingestion): file types, endpoints, and headers
