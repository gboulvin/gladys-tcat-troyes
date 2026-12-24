# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-15

### Added

- First version of the TCAT Troyes integration, created from the Gladys JavaScript template.
- TCAT Troyes device fed by the open GTFS-Realtime feeds: active alerts and next departure at a configured stop.
- `new_alert` scene trigger, `refresh_network` scene action and `network_status` dashboard widget.
- Manifest and documentation in English, French, German and Spanish; cloud transport, France only.

### Removed

- The template's demo devices (weather station, switch, light, plug, motion sensor, camera), its Open-Meteo driver, and their manifest entries, tests and documentation.

### Changed

- Checked the SDK: `@gladysassistant/integration-sdk` was already at its latest version (0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-tcat-troyes/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-tcat-troyes/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-tcat-troyes/releases/tag/v1.1.0
