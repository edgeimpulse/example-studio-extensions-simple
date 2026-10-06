<!-- Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries. -->
<!-- SPDX-License-Identifier: BSD-3-Clause-Clear -->

# Sample images

Shows the images in the training set with their file names and labels, ten at a time.

![A table of the first ten of 300 training images, each a hand making the paper gesture, with their file names and labels, below Previous and Next buttons](screenshot.png)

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

Open http://localhost:8080/ and paste a project API key from the **Keys** tab of the project dashboard, or open the extension from your project in Studio. Use a project with images in its training set.

## How it works

1. `GET /v1/api/{projectId}/raw-data?category=training&dataType=image&limit=10&offset=0` (`listSamples`) returns a page of `samples` and the `totalCount`. An image sample has `chartType` set to `image`. Don't add `excludeSensors=true`, because then image samples report `table` instead.
2. For each sample, `GET /v1/api/{projectId}/raw-data/{sampleId}/image` (`getSampleAsImage`) returns the image.

The image endpoint needs the API key in the `x-api-key` header, so an `<img src>` pointing at it can't load it. The page fetches each image with the key, turns it into an object URL with `URL.createObjectURL()`, and frees the URLs of the previous page with `URL.revokeObjectURL()`. Audio works the same way with `/raw-data/{sampleId}/wav` and an `<audio>` element.

## Learn more

- [Show sample images and audio](https://docs.edgeimpulse.com/tools/extensions/api-access#show-sample-images-and-audio)
- [Studio API reference](https://docs.edgeimpulse.com/apis/studio)
