# Reading the 500-D boarding point

![Annotated north-up plan of the junction and adjacent carriageways with the 500-D shape and timetable points](silk-board.png)

**Central Silk Board is a shared terminal record.** Both 500-D directions reference `qg3wD8Qt` at 12.91803° N, 77.62355° E. Toward Hebbala it starts the pattern. Toward Central Silk Board it ends the pattern. A reliable stand or platform number would need a stop-to-bay assignment and surveyed coordinates. The bundled record contains only name, longitude and latitude. A marker cannot establish a safe crossing.

**SI Apartment HSR Layout provides a direction-specific test.** Record `paWyHNm1` at 12.91677° N, 77.62942° E is the second stop toward Hebbala. Record `c4JvQ68b` at 12.91668° N, 77.62940° E is the penultimate stop toward Central Silk Board. The points are around 10.2 m apart. Search results and shared links must preserve the stop ID even when both names match.

![Cross-section through source-tagged elevated and surface lines](silk-section.png)

## How to read the section

The section intersects source centre lines along longitude 77.62650° E. Northward offsets are relative to latitude 12.91750° N. The OpenFreeMap snapshot identifies two elevated primary lines at −20.4 and +10.0 m, elevated subway lines at −12.7 and −7.1 m, and three surface trunk lines at −14.1, −1.9 and +19.9 m. A line at +34.6 m is tagged service construction. The Hebbala-bound timetable shape intersects at −2.6 m, within about 0.7 m of the middle surface trunk centre line in these datasets. That agreement alone does not establish lane, elevation or walking access. Vertical separation in this diagram represents source tags. No structural heights, physical widths or access permissions were supplied.

Method: decode the transportation layer from the 20261122 OpenFreeMap z14 tile 11724/7599, convert tile coordinates to a local tangent-plane approximation at the junction and intersect with the meridian. Overlay shape 5TOdeIPI from the 500-D Hebbala pattern. The map and section are original schematics from open data; line strokes identify classes. See the visual specification for application stroke widths and the atlas for rendered views.

[OpenFreeMap source tile](https://tiles.openfreemap.org/planet/20261122_124456_pt/14/11724/7599.pbf) · [Bengaluru timetable](https://github.com/shubhfolio565/nagar-yatri/tree/main/dist/data)
