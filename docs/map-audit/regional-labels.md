# Regional colour and label placement · 6 December 2026

Nagar Yatri scored **19/24 (79.2%)**, up from **16/24 (66.7%)**, in four matched desktop views. The biggest change is at state scale. Five state names are readable across southern India and generalised roads connect the cities. At the Anjanapura RTO, two more street names fit alongside the four original timetable stop badges.

![Before and after, from southern India to Anjanapura RTO Office](regional-labels.jpg)

## Matched views and scoring

The comparison used English Google Maps, Chromium at 1200 × 777, device pixel ratio 1, and a central 540 × 340 CSS-pixel crop from each map. Google occasionally included local-script subtitles in its English interface. Only English names count towards Nagar Yatri's label comparison. Baseline captures used public v9 at about 07:52 IST. V12 retained its basemap style byte for byte. The revised captures were taken around 13:04 IST on the same date. Each URL below gives the centre and Google zoom. MapLibre uses one less zoom unit at the same ground scale.

Before editing, the reviewer fixed three equally weighted dimensions. Geometry earns 2 if the principal coast, road or junction anchors align, 1 for partial alignment, and 0 if absent. Hierarchy earns 2 when the important reference names are identifiable and dominant, 1 when some are missing or crowded, and 0 when missing or unreadable. Contrast earns 2 for comparable visual separation, 1 for weaker or excessive emphasis, and 0 when indistinguishable. Scores below follow that order. The overall result divides the sum by 24. This is a qualitative assessment with moderate confidence for these views. The earlier 70% mobile Anjanapura result used a different sample.

| Google reference | Before | Revised | Visible change |
|---|---|---|---|
| [Southern India, z6](https://www.google.com/maps/@16,77,6z?hl=en&gl=in) | 2/1/1 | 2/2/2 | 2 → 5 state names. The Arabian Sea, vegetated areas and connecting roads separate clearly. |
| [Bengaluru, z11](https://www.google.com/maps/@12.98,77.60,11z?hl=en&gl=in) | 2/1/1 | 2/2/1 | 0 → 8 suburb labels. Bengaluru anchors the view. Yellow highway shields appear and the bus route becomes a thin line. |
| [Indiranagar, z14](https://www.google.com/maps/@12.9784,77.6408,14z?hl=en&gl=in) | 2/1/1 | 2/1/1 | Indiranagar and Halasuru are prominent. Three locality, four road and four rail features fit. Four drainage codes disappear. Smaller localities and destinations remain sparse. |
| [Anjanapura RTO Office, z16](https://www.google.com/maps/@12.86477,77.56304,16z?hl=en&gl=in) | 2/1/1 | 2/1/1 | 1 → 3 road names, including 1st A Main Rd and 3rd Main Rd. All four bus badges, the RTO and the lake are identifiable. Google also shows 6th and 8th Cross Road and The Tamarind Tree. |

Rendered symbol feature counts were 25 → 22, 26 → 30, 15 → 11 and 14 → 17 respectively. The query covers each fixed crop and includes glyphs clipped at its edges. One feature can carry both a label and an icon. Google counts above were checked visually. Missing names in a Google comparison can reflect position, source coverage or collisions. At Anjanapura, source geometry confirms English names for 1st A Main Road and 3rd Main Road. Abbreviating the suffix, moving text slightly off the centreline and anchoring to shorter segments made both readable.

## World and regional views

At world scale the overview uses cyan water, a warm land background, vegetation cover, thinner political borders and smaller country names. Available space determines which Indian state codes appear before full state names take over. At Karnataka scale there are still fewer numbered highways, towns and park names than on Google Maps. OpenFreeMap provides few highway references at that zoom. No highway number was inferred from the generalised road geometry. [World comparison](https://www.google.com/maps/@22,52,3z?hl=en&gl=in) · [Karnataka comparison](https://www.google.com/maps/@13.7,77.4,8z?hl=en&gl=in)

![World and Karnataka before and after](regional-overviews.jpg)

## Data, rights and scales

- The global land-cover overview uses the 2024 NASA MODIS combined annual IGBP classification. Forests, shrublands, savannas, grasslands, wetlands, croplands, urban areas and barren ground have separate display colours. The world pyramid contains 85 local PNGs at z0–3. South Asian tiles 3/5/3 and 3/6/3 use higher-resolution observations within the same tile footprints. The overview fades into native OpenFreeMap detail through map zoom 9. It describes 2024 land cover and is too coarse to identify a specific park or property. [NASA layer and colour legend](https://gibs.earthdata.nasa.gov/colormaps/v1.3/MODIS_IGBP_Land_Cover_Type.xml)
- The regional line layer contains 1,722 Natural Earth 1:10m roads, clipped to 59–103°E, 3–40°N, simplified at 0.012° and rounded to three decimals. The extract uses mapped road types and source min_zoom ≤ 6. It fades out at MapLibre zoom 8. This generalised public-domain geometry is used for orientation only. [Source roads](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/roads/)
- City overview text uses 1,756 GeoNames India populated-place sections (PPLX) at map zooms 9.5–11. The supplied ASCII proper name must agree with the primary name after accent and case normalization. The 36 state/territory code anchors come from GeoNames ADM1 records joined to ISO 3166-2:IN names. Anchors and coverage depend on the source. GeoNames attribution appears on the map. [GeoNames download and licence](https://www.geonames.org/export/) · [ISO subdivision codes](https://www.iso.org/obp/ui/#iso:code:3166:IN)
- Native OSM suburbs, quarters and neighbourhoods use the same ranked English placement rules throughout India. World scale, density and name availability affect how many fit. Local street labels at map zooms 13.5–16.5 use a short suffix where appropriate. Higher zooms retain full names. The selected bus line starts at map zoom 8 and individual route stops at 11.5 on both renderers. Original yellow NH and green AH shields use the reference present in the source. The existing sprite catalogue supplies other map icons.
- Zero additional map services are billed. The NASA, Natural Earth and GeoNames extracts are bundled static assets. OpenFreeMap continues to serve detailed map tiles.

## Verification

Desktop WebGL and phone-sized Canvas tests covered both 36-stop 500-D directions, Demo on/off, Anjanapura stop search, 215-B and repeated zoom-in/zoom-out transitions. The shield assets and the original icon set load together. Supplied world, regional and city screenshots informed the design. Four additional rendered spot checks at Mumbai, Delhi, Maddur and London returned 19, 15, 7 and 28 symbol features respectively. They check coverage and rendering only. Six Node tests, the timetable integrity check and style validation passed.

Public Site v13 deployed application commit `94c6e63` at approximately 13:08 IST. The public style, application scripts, sample land tile, both GeoJSON extracts, high-DPI shield bitmap and favicon matched GitHub byte for byte. The same-origin fleet endpoint returned three demo vehicles. Both public renderers passed the route, stop, demo and zoom checks after deployment. [Live Nagar Yatri](https://nagar-yatri.beigemotor3.chatgpt.site)

The two remaining low-scoring views are Indiranagar and Anjanapura. Next compare source names and collision decisions at those two centres for missing localities, destinations and cross streets.
