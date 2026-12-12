# Country asset generator

## Overview

[prepare-countries.mjs](./prepare-countries.mjs) builds the two country assets used for hover selection. The input is a local GeoJSON FeatureCollection containing Natural Earth country boundaries. The [asset provenance](../public/assets/sources.md) identifies the source release and geographic conventions.

## Interface

Run from the project root with dependencies installed and the path to the downloaded GeoJSON as the first argument.

```sh
node scripts/prepare-countries.mjs /path/to/ne_50m_admin_0_countries.geojson
```

Each feature supplies `properties.ADM0_A3` for sorting, `properties.ADMIN` for the displayed name, and Polygon or MultiPolygon coordinates in longitude/latitude order. Output paths resolve against the process working directory.

## Invariants

- Country IDs start at one and follow the sorted `ADM0_A3` order. When two countries cover the same pixel center, the later feature in that order owns the raster pixel. Both countries retain their vector rings. Index zero in the border array is `null`.
- The north-up 4096 × 2048 raster uses the original GeoJSON coordinates for its even–odd scanline fill. A pixel whose center falls outside every country keeps ID zero. Its red channel holds the low eight bits of the ID and its green channel holds the high eight bits.
- Each JSON record contains `name` and `rings`. The generator retains ring order and winding, includes islands and holes, and rounds the JSON coordinates to three decimal places. Rasterizing those rounded borders can change pixels near a boundary. A small island can have vector geometry even when no pixel center falls on its land.

## Side Effects

The script reads the entire input file, then writes [country-ids.png](../public/assets/country-ids.png) followed by [country-borders.json](../public/assets/country-borders.json). It expects the output directory to exist. A failure during writing can leave a partial or mismatched pair. Rerun with the same input and verify both outputs before publishing them together.

## Verification

After regeneration, bump the shared `version` in [loadCountries](../src/countries.ts) so browsers refresh both files together. Use the Natural Earth release followed by a revision number. Publish both assets and the new build together.

Run `npm test` from the project root. The [country tests](../tests/countries.test.ts) decode the bundled PNG and check water, the longitude seam, border IDs, multipart countries and small-country hover targets.
