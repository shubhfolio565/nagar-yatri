# Bengaluru rider audit · 6 December 2026

We compared public Site v13 (application `94c6e63`, GitHub handoff `6ef6d73`) with live Google Maps and tested changes on the existing Bengaluru timetable. An OpenStreetMap feature, a surveyed boarding bay and a scheduled GTFS stop supply different kinds of evidence.

## Five findings for riders

1. **Two identical names can mean two boarding points.** The two SI Apartment HSR Layout records on 500-D are about 10 m apart. Search now gives a direction under each matching name. The selected pattern identifies the next stop. [Paired phone views](interactions.md)
2. **An arrival and a departure can also share one point.** Both 500-D patterns use the same Central Silk Board coordinate. The stop panel distinguishes a departing trip from one ending there. A pointed sign keeps the selected record visible over the route, and chevrons show travel direction where the shape supports it. [Measured junction plan and section](boarding.md)
3. **Panning is part of finding the stop.** A rider can dismiss the popup, explore, and use Show stop to return to the selected coordinate. Back restores the previous stop and direction. A delayed shape response respects a pan made while loading. [Camera and history checks](interactions.md)
4. **A missing vehicle carries several possible meanings.** A successful empty demo response reports zero. A feed failure clears the markers, explains the outage and retries. Stale markers carry a dashed outline, a word and an age. Map key explains these states and the symbols riders see. [Visual system and original symbol sheet](visual-system.md)
5. **Display text and identity need separate rules.** All 10,165 bundled stop records have usable source spellings, but vector tiles can contain missing or mixed-script names. Both renderers check names and preserve the geometry. Search, route lists and restored links resolve timetable records by stable ID. [Naming rules and worked example](names.md)

## Findings-to-release register

R1–R6 shipped on the existing public Site in **v14** at 20:59 IST on 6 December 2026. The main implementation commit was [3a2bfcd](https://github.com/shubhfolio565/nagar-yatri/commit/3a2bfcd5cd929f8f244d7b47f5adc2678fdeb4c3). [af15f6b](https://github.com/shubhfolio565/nagar-yatri/commit/af15f6bf3610c689fdb4343a4475749c7c81b635) corrected the Canvas tip offset for R3 and is the deployed application commit. R7 records the outstanding external dependencies.

| ID | Baseline evidence and rider impact | Decision / affected files | Acceptance check and evidence |
|---|---|---|---|
| R1 | Raw names could reach controls or map text, including mixed-script names. | Resolve timetable, feed and vector display fields in names.js, map-names.js, app.js, canvas-map.mjs and liberty.json. | Full timetable, synthetic edge cases and a Kannada browser preference. [Names](names.md) |
| R2 | Opposite-side stop names matched; the shared terminal record gave neither boarding side nor departing direction. | Show direction hints, next stop, arrival/departure and coordinate limits in app.js. | Compare the two SI Apartment IDs and both 215-B terminal states. [Journey captures](interactions.md) |
| R3 | A temporary popup could be dismissed, and the single route line competed with arterial roads. | Persistent pin, casing, stop rings, original signs and validated chevrons in both renderers. | Selection stays at the source coordinate; missing or ambiguous shape suppresses arrows. [Specification](visual-system.md) |
| R4 | The baseline lacked a dedicated way back to a selection after exploring. | Selection history, Show stop/route, interruption checks and reduced motion in app.js and canvas-map.mjs. | Restore an exact ID and pattern with Back, recenter after dragging, interrupt delayed shape. [Motion checks](interactions.md) |
| R5 | Staleness relied heavily on color. Similar empty maps can represent different feed states. | Two-level map key, consistent symbols, explicit ages and empty/unavailable wording in index.html, app.js and style.css. | Compare fresh/stale, zero and outage/recovery; check legends on touch. [Fleet verification](verification.md) |
| R6 | Reduced-height phone search had a 40.2 px first result and limited room for choices. | 44 px touch rows, responsive map height and keyboard-aware layout in style.css and index.html. | Compare Anjanapura at 393 × 510. [Before and after](interactions.md) |
| R7 | Physical crossing access, bay/entrance coordinates, platform assignments and independent real vehicle counts have no verified source in the bundled timetable. | Use a timetable coordinate, next stop and local boarding-side qualification. Keep the fleet opt-in and synthetic. | [Cross-section and exact source fields](boarding.md) · [Production access research](../../research/fleet-validation.md) |

## Evidence

- [Matched map atlas](atlas.md)
- [Google Maps interactions and controls](google-interactions.md)
- [Place and service symbols, colors, widths, layer order and data decisions](visual-system.md)
- [Timetable, browser and public release verification](verification.md)
