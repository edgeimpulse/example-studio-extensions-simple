<!-- Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries. -->
<!-- SPDX-License-Identifier: BSD-3-Clause-Clear -->

# Label counts

Counts the training samples for each label and marks labels with fewer than 20 samples, so you can see which classes need more data.

![A table of training samples per label in a rock-paper-scissors project, Rock 81, Scissors 95, and Paper 116, with none under 20](screenshot.png)

## Register

| Field | Value |
| --- | --- |
| URL | `http://localhost:8080/` during development |
| Location (`navbarLocation`) | `data_acquisition` |
| Required API key role (`requiredApiKeyRole`) | `readonly` |
| Authentication method (`authMethod`) | `api_key_via_postmessage` |
| Visibility (`visibility`) | `project` during development |

## Run

```sh
node server.js
```

Open http://localhost:8080/ and paste a project API key from the **Keys** tab of the project dashboard, or open the extension from your project in Studio.

## How it works

1. `GET /v1/api/{projectId}` (`getProjectInfo`) returns `dataSummaryPerCategory.training.labels`, the labels in the training set.
2. For each label, `GET /v1/api/{projectId}/raw-data/count?category=training&labels=["<label>"]` (`countSamples`) returns `{ count }`. The `labels` parameter is a JSON array in a string.
3. The table lists the labels from fewest samples to most.

The page makes one request per label, one at a time, so a project with many labels takes a moment. Change `MIN_SAMPLES` in `app.js` to use another threshold, or `category` to count the test set.

## Learn more

- [Call Edge Impulse APIs](https://docs.edgeimpulse.com/tools/extensions/api-access): find endpoints in the OpenAPI spec and call them
- [Studio API reference](https://docs.edgeimpulse.com/apis/studio)
