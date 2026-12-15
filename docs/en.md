# TCAT Troyes

Follow the TCAT bus network of Troyes (Troyes Champagne Métropole) from Gladys: service alerts, vehicles in service and the next departure at a stop. The integration reads the network's open real-time data (GTFS-Realtime, published on transport.data.gouv.fr): no account and no API key. It works through the cloud, and only for the network of Troyes (France).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **TCAT Troyes** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

- **Stop identifier** (optional): the GTFS `stop_id` of the stop whose next departure you want. It is found in the `stops.txt` file of the TCAT GTFS data. Leave it empty to skip the next departure.
- **Refresh interval**: how often the feeds are read (60 s minimum, 300 s by default).

The **Test the TCAT feeds** button checks that the data can be read.

## Usage

Create the **TCAT Troyes** device from the discovery tab. It carries two values: **Active alerts** (number of service alerts in force) and **Next departure** (minutes, only with a stop identifier). You can chart them and use them in scenes.

## Scenes and dashboards

- **Trigger "New TCAT alert"**: fires once for each new alert, never for those already in force when the integration starts. Filter by effect (detour, no service...). Variables: effect, lines, title, description.
- **Action "Refresh the TCAT network"**: reads the feeds now and returns the number of alerts, the number of vehicles and the minutes to the next departure (-1 if none).
- **Widget "TCAT network"**: alerts, next departure, vehicles in service, the latest alert and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-tcat-troyes/issues). Data: TCAT / Troyes Champagne Métropole, ODbL licence.
