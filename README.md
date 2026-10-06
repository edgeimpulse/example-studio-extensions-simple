# Simple Edge Impulse Studio extension examples

Small, complete examples of [Edge Impulse Studio extensions](https://docs.edgeimpulse.com/studio/extensions): web apps that Studio loads in an iframe inside a project. Each example is an HTML page and a short script that run in the browser as they are.

- **No dependencies and no build step.** No npm packages, frameworks, or CDNs.
- **Nothing from Edge Impulse but the APIs.** The examples call the Studio and ingestion APIs with `fetch`. They don't use the API bindings, Studio's CSS, or the Edge Impulse design system.
- **No styling,** so the code shows only how the page talks to Studio.

Copy the example closest to your tool, then build on it with any language, framework, or styling.

## Examples

| Example | What it shows | Location | Role |
| --- | --- | --- | --- |
| [hello-project](hello-project/) | Connecting to Studio, and the connect form for running the page on its own | `project` | `readonly` |
| [label-counts](label-counts/) | Calling the Studio API: counting training samples per label and flagging labels with fewer than 20 | `data_acquisition` | `readonly` |
| [sample-images](sample-images/) | Showing sample images, which need the API key, a page at a time | `data_acquisition` | `readonly` |
| [upload-samples](upload-samples/) | Adding files to the dataset with the ingestion API | `data_acquisition` | `ingestiononly` |
| [shared-state](shared-state/) | Saving a note the whole team shares, and handling conflicting saves | `project` | `readonly` |
| [learn-block-data](learn-block-data/) | Reading files that a learning block wrote during training | `learn_block` | `readonly` |

*Location* and *Role* are the `navbarLocation` and `requiredApiKeyRole` to [register](https://docs.edgeimpulse.com/studio/extensions#registration-fields) the example with.

## Run an example

You need Node.js 18 or later, only to serve the files.

```sh
git clone https://github.com/edgeimpulse/example-studio-extensions-simple.git
cd example-studio-extensions-simple/hello-project
node server.js
```

Open http://localhost:8080/ and paste a project API key from the **Keys** tab of the project dashboard. The page keeps the key in memory only, so reloading the page forgets it.

To open the example inside Studio:

1. [Register an extension](https://docs.edgeimpulse.com/studio/extensions#register-an-extension) with the URL `http://localhost:8080/`, **Project** visibility, the location and role from the table above, and the authentication method `api_key_via_postmessage`.
2. Add it to your project from **Extensions**, and open it.

See [Test inside Studio](https://docs.edgeimpulse.com/tools/extensions/test-and-deploy#test-inside-studio) for details. To use another port, run `PORT=3000 node server.js` and register that URL instead.

### Use an HTTPS tunnel

Chromium-based browsers and Firefox treat `http://localhost` as secure, so Studio can show it in a frame. Safari blocks it as insecure content. To test in any browser, put an HTTPS tunnel in front of the dev server and register the tunnel's URL instead of `http://localhost:8080/`.

For example, with a [Cloudflare Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), which needs [`cloudflared`](https://developers.cloudflare.com/tunnel/downloads/) but no account:

```sh
node server.js
# In a second terminal:
cloudflared tunnel --url http://localhost:8080
```

`cloudflared` prints a URL such as `https://random-words.trycloudflare.com`. Set it as the URL of your development extension, then open the extension in Studio. `server.js` doesn't need any changes, because its headers pass through the tunnel.

- **The URL changes** every time you start a Quick Tunnel, so you have to update the extension's URL, and Studio asks you to grant access again. For a URL that stays the same, [create a named tunnel](https://developers.cloudflare.com/tunnel/get-started/) on your own domain.
- **Anyone with the URL can open the page** while the tunnel runs. The dev server only serves the example's folder, and the API key never goes through the tunnel: Studio passes it to the page with `postMessage`, and the page calls the Edge Impulse APIs directly. Stop the tunnel when you're done.
- **Nothing can come before the page.** Studio can't frame a warning or sign-in page, so don't use a tunnel that shows one first, or an option such as `--allowed-mail` that adds one.
- **Company networks often block tunnel services.** If yours does, test in a Chromium-based browser or Firefox with `http://localhost` instead.

## How the examples work

Every example has the same six files:

| File | What it does |
| --- | --- |
| `index.html` | The page |
| `app.js` | What the example does |
| `studio.js` | Connects to Studio and calls the APIs. The same in every example. |
| `server.js` | Serves the folder for development, with the headers Studio needs. The same in every example. |
| `README.md` | What the example does, and how to register and run it |
| `screenshot.png` | The example connected to a real project |

`studio.js` follows the [Studio extension contract](https://docs.edgeimpulse.com/tools/extensions/build):

- It reads the context Studio adds to the URL: `projectId`, `impulseId`, `dspId`, `learnId`, `studioHost`, `ingestionHost`, and `sharedState`.
- Inside Studio (`apiKey=__POSTMESSAGE__`), it asks Studio for the API key with `postMessage`, and accepts the reply only from the Studio page that frames it.
- Opened on its own, it shows a form for a project API key, with optional Studio and ingestion hosts under **Advanced**.
- It sends the key only to `https://` Edge Impulse hosts, to `localhost` while the page itself runs on `localhost`, and to exact origins you add to `TRUSTED_ORIGINS` at the top of the file.
- It tells Studio the page height, so Studio sizes the frame to fit.

It exports `connect()`, `studioFetch()`, `studioJson()`, `ingestionFetch()`, `describeError()`, `context`, `missingParams()`, `showStatus()`, and `el()`, a small helper that creates elements and adds API data as text. Give the fetch functions a path from the API reference, such as `/api/${projectId}/raw-data`: `studioFetch()` adds `{studioHost}/v1`, and `ingestionFetch()` adds `{ingestionHost}`.

The pages render data from the APIs as text, never as HTML, and never store the API key.

### Response headers

`server.js` sends this Content Security Policy, shown on several lines here:

```text
default-src 'self';
base-uri 'self';
connect-src 'self' https://studio.edgeimpulse.com https://ingestion.edgeimpulse.com;
form-action 'self';
frame-ancestors 'self' https://studio.edgeimpulse.com;
img-src 'self' data: blob:;
media-src 'self' blob:;
object-src 'none';
script-src 'self';
style-src 'self' 'unsafe-inline'
```

It's stricter than the [recommended policy](https://docs.edgeimpulse.com/tools/extensions/test-and-deploy#set-response-headers), because the examples load nothing from other hosts and only call the APIs. If you add the API bindings, job monitoring over websockets, or anything else from another host, switch to the recommended policy and add the origins you need. `server.js` also sends `Referrer-Policy: no-referrer` and `X-Content-Type-Options: nosniff`, and never `X-Frame-Options`, which would stop Studio from framing the page.

For a private Studio deployment, set `STUDIO_ORIGIN` and `INGESTION_ORIGIN` when you start the server, and add the same origins to `TRUSTED_ORIGINS` in `studio.js`.

## Deploy

`server.js` is for development. In production, serve the folder from any HTTPS static host that can set response headers, send the same headers, and register the HTTPS URL. See [Deploy](https://docs.edgeimpulse.com/tools/extensions/test-and-deploy#deploy).

## Build an extension with an AI agent

The `ei-build-studio-extensions` [Agent Skill](https://docs.edgeimpulse.com/tools/agent-skills) teaches an AI coding agent how to build Studio extensions in any framework:

```sh
npx skills add edgeimpulse/agent-tools --skill ei-build-studio-extensions
```

To add an example to this repository, follow [AGENTS.md](AGENTS.md).

## Learn more

- [Studio extensions](https://docs.edgeimpulse.com/studio/extensions): what extensions are, and how to register them
- [Build an extension](https://docs.edgeimpulse.com/tools/extensions/build): the context, the API key, the iframe, and security
- [Call Edge Impulse APIs](https://docs.edgeimpulse.com/tools/extensions/api-access)
- [Shared state](https://docs.edgeimpulse.com/tools/extensions/shared-state)
- [Test and deploy](https://docs.edgeimpulse.com/tools/extensions/test-and-deploy)
- [Studio API reference](https://docs.edgeimpulse.com/apis/studio) and [OpenAPI spec](https://studio.edgeimpulse.com/openapi.yml)
- [Ingestion API reference](https://docs.edgeimpulse.com/apis/ingestion)

## License

[The Clear BSD License](LICENSE)
