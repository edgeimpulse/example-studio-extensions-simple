<!-- Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries. -->
<!-- SPDX-License-Identifier: BSD-3-Clause-Clear -->

# Learning block data

Lists the files a learning block wrote to `/home/custom_data` during training, and shows the one you pick: images as images, text and JSON as text, and the size of anything else.

![Three files a learning block wrote during training, with validation.png open below the list, a chart of validation F1, precision, and recall per epoch](screenshot.png)

## Register

| Field | Value |
| --- | --- |
| URL | `http://localhost:8080/` during development |
| Location (`navbarLocation`) | `learn_block` |
| Required API key role (`requiredApiKeyRole`) | `readonly` |
| Authentication method (`authMethod`) | `api_key_via_postmessage` |
| Visibility (`visibility`) | `project` during development |

On the `learn_block` location, Studio passes `impulseId` and `learnId` in the URL.

## Write the data

Custom data comes from the training script of a [custom learning block](https://docs.edgeimpulse.com/studio/organizations/custom-blocks/custom-learning-blocks#custom-data-for-extensions) or a block in [expert mode](https://docs.edgeimpulse.com/studio/projects/learning-blocks/expert-mode). Add something like this to the script:

```python
import json, os

out = "/home/custom_data"
os.makedirs(out, exist_ok=True)
with open(os.path.join(out, "manifest.json"), "w") as f:
    json.dump({"version": 1, "files": ["scores.csv"]}, f)
with open(os.path.join(out, "scores.csv"), "w") as f:
    f.write("sample_id,score\n")
```

Then train the block.

## Run

```sh
node server.js
```

Open the extension from the learning block's page in Studio. To run it on its own, add the learning block's ID to the URL, such as http://localhost:8080/?learnId=5, and paste a project API key from the **Keys** tab of the project dashboard. Without a `learnId`, the page asks you to open it from a learning block.

## How it works

1. `GET /v1/api/{projectId}/learn-data/{learnId}/custom-data/list` (`listLearnBlockCustomDataFiles`) returns `{ files: [{ path, mimeType, size }] }`. A block that hasn't been trained, or doesn't write custom data, returns an empty list, and the page says to train it.
2. `GET /v1/api/{projectId}/learn-data/{learnId}/custom-data/read?path=<path>` (`readLearnBlockCustomDataFile`) returns a file. `path` is relative to `/home/custom_data`, exactly as the list returns it.

Text is shown with `textContent`, so an HTML file shows as source code. Images are shown from an object URL, because the request needs the API key.

## Learn more

- [Read learning block custom data](https://docs.edgeimpulse.com/tools/extensions/api-access#read-learning-block-custom-data)
- [Studio API reference](https://docs.edgeimpulse.com/apis/studio)
