# A Bengaluru rider’s map

The redesign first shipped in v29. On 8 December at 07:42 IST, v30 shipped the fix for losing a chosen timetable pattern when the next bus location arrives. Fresh desktop and responsive phone sessions verified the published release. [Public Site](https://nagar-yatri.beigemotor3.chatgpt.site/) · [Application commit](https://github.com/shubhfolio565/nagar-yatri/commit/35665697465d4e51bc29b02baa5dba5e8b7d20ff) · [Verification and v26 to v30 screenshots](verification.md)

The baseline for the matched comparisons is Nagar Yatri v26, application `2b5e035` and handoff `c4fab00`. The redesign was reconciled with public v27, `309c441`, which another editor published during this audit. Tapping a bus continues to expose the tracked route and same-route reports, stop rings and known or uncertain timetable patterns.

The v28 correction hiding the pattern selector for confirmed trips (application `ec95359`, handoff `4467e04`) is included as well.

## Design and evidence

- [BengaluruBus.one desktop and touch audit](reference.md), with the six-column comparison, measurements and labeled interaction sequences.
- [Two phone concepts and the layout decision](layout.md). Desktop places selection and map side by side. On phones, search stays at the top and the selected stop or vehicle receives a separate, scrollable panel.
- [Map bounds, enlarged text and control hit tests](layout-checks.md).
- [Before-and-after busy map](compare-busy.jpg) · [Keyboard-space search](compare-search.jpg) · [Selected stop](compare-stop.jpg) · [Verification matrix](verification.md)
- [Badge contrast, overlapping positions and fleet continuity](fleet.md).

## Findings and acceptance criteria

| Severity | Reproduction (v26 unless specified) | Change | Retest |
|---|---|---|---|
| High | On v29, select an ambiguous 362-C report, choose a timetable pattern, then update the same vehicle with a new fix timestamp. The pattern selection clears. | Retain the rider’s choice while it is valid for the same vehicle and route. | Passed on public v30 with controlled changing timestamps on WebGL and Canvas. |
| High | Open two reports at the same coordinate. Zoom the group until it separates, then try to choose each report. | At detailed scales a chooser exposes each represented bus by ID. Selecting an assigned bus keeps v27’s route focus and Show all buses. | Check both bus IDs, stale and unassigned reports, highlighted state and focus return on WebGL and Canvas. [Fleet evidence](fleet.md) |
| High | Open Anjanapura, choose a serving route and read the stop near the edge of the phone sheet. | The map has its own viewport. Fits use its actual dimensions. The name and serving destinations precede secondary information. | Check the exact pin and hit-test actionable controls at 320 px, 393 px and tablet width. [Layout measurements](layout-checks.md) |
| High | Keep a reported bus selected and fail the next fetch. | Keep the last-known report card with explicit status. Remove unsupported current markers and geometry. | Compare a failed request, a successful empty snapshot and recovery. [Fleet evidence](fleet.md) |
| Medium | Search for 500-D with a keyboard. Press Down twice; try Enter directly in the field; then press Escape in details. | Arrows traverse result rows. Enter transfers focus to the new selection. Escape closes the active search, key or selection. | The second Down reaches the Hebbala row; direct Enter focuses route details; Escape returns to the search field. |
| Medium | Fail the 500-D shape bucket request. V26 silently joined its 36 stops by straight segments. | Draw the known stops, explain the missing route line, and offer Retry route line. | Zero line vertices during failure, all 36 stops retained, source geometry restored by Retry without an automatic refit. |
| Medium | Inspect route labels against all five fills and try a touch on a small heading disc. | Keep the verified five family colors. Choose contrasting label text and expand the touch target independently of the symbol. | Computed fill and text checks, five legend swatches, seven route examples and the 500-D demo. [Fleet evidence](fleet.md) |
| Medium | Type a stop name with the keyboard taking up space, then try the fleet refresh underneath the results. | Search uses its own band and bounded result list. Narrow search temporarily hides map actions that would otherwise be under results. | Test the actual element hit at the center of each visible control, then Escape to restore the map actions. [Layout measurements](layout-checks.md) |

## Data checks

The unchanged Bengaluru timetable contains 9,350 patterns, 5,359 route IDs, 5,211 displayed names and 10,165 stops. The integrity report passed with zero broken references and zero invalid coordinates. Deleting the Central Silk Board stop `qg3wD8Qt` in a temporary copy correctly failed and identified 104 broken references, including a 500-D pattern toward Central Silk Board, its shape, route ID and stop sequence number.

A genuine response from the public Reclaim-backed endpoint contained 5,194 reports in one baseline observation. Counts fluctuate by observation time. Route-code color indicates a family, and a stale last fix cannot establish that a vehicle is still at that location. Scripted empty, delayed, coincident and outage responses are controlled reproductions. Physical bus movements, safe crossings and a native Android keyboard were outside the browser test.
