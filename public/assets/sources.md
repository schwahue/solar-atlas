# Asset sources

The planet, Moon, Sun and Earth day/night textures are resized JPEG derivatives of [Solar System Scope textures](https://www.solarsystemscope.com/textures/), by Solar System Scope, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Earth maps retain their global equirectangular projection, Greenwich at center and north at top. The satellite view uses 4096 × 2048 derivatives of 8k_earth_daymap.jpg and 8k_earth_nightmap.jpg. Cloud cover from 8k_earth_clouds.jpg is blended into daylight and attenuates night lights. The other source filenames are 2k_venus_surface.jpg and 2k_NAME.jpg.

Country boundaries are derived from [Natural Earth 1:50m Admin 0 Countries, release v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_admin_0_countries.geojson), public domain. Boundaries follow the dataset’s default de facto viewpoint. Country IDs are local to this release. From the project root, run the following against the downloaded GeoJSON to regenerate both the 4096 × 2048 ID image and matching border rings.

    node scripts/prepare-countries.mjs /path/to/ne_50m_admin_0_countries.geojson

## National anthem recordings

The player covers the eleven [ASEAN member states](https://asean.org/member-states/). Each local MP3 is an audio-only conversion of the recording below. The source file pages identify the recordings as public domain and provide the performance and composition credits.

| Country | Source recording |
| --- | --- |
| Brunei | [Brunei anthem.ogg](https://commons.wikimedia.org/wiki/File:Brunei_anthem.ogg) |
| Cambodia | [United States Navy Band - Nokoreach.ogg](https://commons.wikimedia.org/wiki/File:United_States_Navy_Band_-_Nokoreach.ogg) |
| Indonesia | [Indonesia Raya instrumental.ogg](https://commons.wikimedia.org/wiki/File:Indonesia_Raya_instrumental.ogg) |
| Laos | [National Anthem of Laos.ogg](https://commons.wikimedia.org/wiki/File:National_Anthem_of_Laos.ogg) |
| Malaysia | [Negaraku instrumental.ogg](https://commons.wikimedia.org/wiki/File:Negaraku_instrumental.ogg) |
| Myanmar | [U.S. Navy Band - Kaba Ma Kyei.oga](https://commons.wikimedia.org/wiki/File:U.S._Navy_Band_-_Kaba_Ma_Kyei.oga) |
| Philippines | [Lupang Hinirang instrumental.ogg](https://commons.wikimedia.org/wiki/File:Lupang_Hinirang_instrumental.ogg) |
| Singapore | [Majulah Singapura.ogg](https://commons.wikimedia.org/wiki/File:Majulah_Singapura.ogg) |
| Thailand | [Thai National Anthem - US Navy Band.ogg](https://commons.wikimedia.org/wiki/File:Thai_National_Anthem_-_US_Navy_Band.ogg) |
| Timor-Leste | [East Timorese national anthem.wav](https://commons.wikimedia.org/wiki/File:East_Timorese_national_anthem.wav) |
| Vietnam | [National Anthem of Vietnam.ogg](https://commons.wikimedia.org/wiki/File:National_Anthem_of_Vietnam.ogg) |
