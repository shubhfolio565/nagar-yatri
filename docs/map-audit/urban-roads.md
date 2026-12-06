# Urban roads across four cities · 6 December 2026

The earlier **79.2%** came from a qualitative visual review of four Indian views at different scales. Southern India earned 6/6, Bengaluru 5/6, Indiranagar 4/6 and Anjanapura 4/6. The reviewer awarded up to two points for geometry, label hierarchy and contrast. That gave 19/24. Road thickness had no dedicated measurement. [Earlier rubric and scored views](regional-labels.md)

## Road-width measurements

The same worldwide style now gives local connecting streets less width and contrast than major corridors at city scale. Values below are median visible stroke widths in CSS pixels. Each pair shows the v13 baseline and this release, on the same projection and centre.

| View at Google zoom 12 | Secondary roads, before → revised | Google | Major roads, before → revised | Google | Road rubric |
|---|---:|---:|---:|---:|---:|
| [Bengaluru](https://www.google.com/maps/@12.92,77.59,12z?hl=en) | 3.2 → 2.1 | 2.0 | 4.0 → 4.5 | 4.5 | 4/6 → 6/6 |
| [Mumbai](https://www.google.com/maps/@19.065,72.875,12z?hl=en) | 3.2 → 2.5 | 1.6 | 4.5 → 4.6 | 4.3 | 5/6 → 6/6 |
| [London](https://www.google.com/maps/@51.515,-0.115,12z?hl=en) | 3.2 → 1.7 | 1.1 | 4.4 → 4.0 | 3.0 | 3/6 → 6/6 |
| [Tokyo](https://www.google.com/maps/@35.685,139.755,12z?hl=en) | 3.2 → 2.0 | 2.4 | 4.4 → 4.5 | 3.9 | 5/6 → 5/6 |

![Matched views of Bengaluru, Mumbai, London and Tokyo before and after tuning road widths](urban-roads.jpg)

The mean absolute error in each city’s median secondary-road width fell from **1.43 to 0.50 CSS px**, weighting all four cities equally. Mumbai remains about 0.9 px too wide, a visible difference against a 1.6 px reference. Tokyo’s major roads are lighter than the reference (46 versus 70 luma units of contrast).

The narrow road rubric moved from **17/24 (70.8%) to 23/24 (95.8%)**. It only covers the two stroke widths and luminance contrast at these four centres and this zoom. Different street classifications, paired carriageways, missing landmarks, map labels and the transit overlay can still make the maps look different. Worldwide visual similarity remains unmeasured.

## What still looks different in the same crops

In Bengaluru the revised crop gives Banashankari and Cubbon Park labels, alongside 16 neighbourhood features. The Google reference spreads attention across places a rider might recognise, including Shree Banashankari Amma Temple, the Indian Institute of Management and Royal Meenakshi Mall. In Mumbai the revised view marks the airport with a plane symbol and heavily emphasises locality names. Google also shows R CITY, Bandra Fort and PD Hinduja Hospital. A width score cannot capture that difference. Further work should check source availability and label collisions for these destinations across neighbouring zooms.

| Revised crop | City, locality and other place-name features | Supplemental landmark features | Road shield features | Airport features |
|---|---:|---:|---:|---:|
| Bengaluru | 17 | 2 | 1 | 0 |
| Mumbai | 17 | 0 | 2 | 1 |
| London | 13 | 9 | 2 | 0 |
| Tokyo | 19 | 8 | 10 | 0 |

The counts come from rendered symbol features intersecting the fixed crop, including features partly outside the image. A feature may include both text and an icon. Zero supplemental landmarks in Mumbai describes this crop at this scale. It does not establish that these places are missing from the underlying detailed tiles.

## How to check the comparison

Desktop Chromium used a 1200 × 777 viewport and a centred 540 × 340 CSS-pixel map crop at device pixel ratio 1. The capture used Google zoom 12 and MapLibre zoom 11, which give the same geographic scale. View links in the table specify the centres. The English Google reference sometimes displays local scripts as well. The app retains English labels.

The auditor fixed the centres, tiers and thresholds before inspecting the revised captures. For each tier, the sampling script found clear stretches identifiable in both the v13 and Google views, required minimum contrast and separated sample centres by at least 55 px. There were 32 starting transects. A highway shield, an overlapping place name and a junction made three unsuitable for measuring the bare road. A paired render with landmark paint switched off identified a fourth contaminated reading at the Natural History Museum in London. All four were excluded from every version. The remaining 28 favour clearly identifiable streets and are a small, non-random sample.

At each location, measure perpendicular to the road in 0.2 px steps. Take the median across 11 parallel profiles spanning 10 px along the road. Width is the distance between the two half-contrast crossings. Contrast is the peak difference from the median flanking background using weighted sRGB luma. The CSV records the crop coordinates, along-road direction, widths and contrast values for every included sample. [Individual transects](road-transects.csv)

Each city has three equally weighted checks. Major and secondary width each earn 2 points for a median within 1 CSS pixel of Google, 1 within 2.5 pixels, and 0 beyond that. The mean absolute contrast error across the two tiers earns 2 points within 10 luma units, 1 within 25 and 0 beyond. Rounding in the table is for display. The percentages use unrounded measurements. One pixel can be a noticeable difference on a narrow street, even when a width passes the threshold.

## Global behaviour and source coverage

- Motorways and trunks have visible casings. Primary roads recede at city scale, and secondary and tertiary streets have narrower, lighter strokes. Roads, bridges and tunnels follow the same hierarchy in both map renderers. The style transitions back to street-detail widths as the user zooms closer.
- City labels vary in size by place rank. Neighbourhood labels receive more space at city scale. Early park and landmark labels use the available source names. The Bengaluru timetable overlay keeps smaller route-stop rings at the widest selectable scales and retains its tap area.
- The earlier South Asia road extract and India-only suburb overview are replaced by worldwide static vector tiles, including 25,570 regional road features, 163,970 populated-place sections and 9,299 landmarks. The regional road overview runs from MapLibre zoom 4.5 to 8. City overview labels use GeoNames at zooms 9.5–11 before native OpenFreeMap neighbourhoods take over. Landmarks at zooms 10–13 require a GeoNames record linked to English Wikipedia and a usable name. Frequency of alternate names helps prioritize labels during collisions. Coverage and importance vary by city. These sources cannot reproduce Google's place inventory.
- The loader requests only the overview tiles needed for the view. Natural Earth supplies the roads, GeoNames supplies CC BY 4.0 place data, and OpenFreeMap supplies detailed OSM tiles. The static extracts add no paid map API. [Build script](../../scripts/build_overview.py) · [Natural Earth](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/roads/) · [GeoNames](https://www.geonames.org/export/)
