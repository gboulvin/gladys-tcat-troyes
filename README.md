# TCAT Troyes

Alerts, vehicles and next departures of the TCAT bus network in Troyes (France), from the open GTFS-Realtime feeds. Cloud, no account, no API key.

_Intégration TCAT Troyes pour Gladys Assistant._

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

## Install

From Gladys: **Integrations** → external integrations store → **TCAT Troyes** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-tcat-troyes · Open in a codespace: https://codespaces.new/gboulvin/gladys-tcat-troyes

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-tcat-troyes:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
