# Colour and camera audit · 6 December 2026

Five matched 320 × 160 CSS-pixel mobile crops centred on Anjanapura RTO Office (12.86477, 77.56304) used Google-equivalent zooms 10, 13, 16, 18 and 21. The existing rubric gives two points each for geometry, label hierarchy and contrast. Controls and animations were tested separately.

| Scale | Before | Revised | Observation |
|---|---:|---:|---|
| City, 10 | 4/6 | 4/6 | Regional land colours, city emphasis and shields still differ. |
| Neighbourhood, 13 | 4/6 | 4/6 | Parks read more distinctly. Google gives neighbourhood names and destinations more prominence. |
| Street, 16 | 4/6 | 4/6 | The sampled lake changed from RGB (166,223,242) to (143,218,237), matching the reference. Cross-street and landmark names remain sparse. |
| Buildings, 18 | 4/6 | 4/6 | Neutral ground improves separation. The reference still has stronger road contrast and more stop badges. |
| Junction, 21 | 4/6 | 5/6 | The dominant road fill changed from (198,208,218) to (169,185,201). Ground changed from (246,245,243) to (247,247,247). Both now match the sampled reference colours. |

The visual score moved from **20/30 (66.7%) to 21/30 (70.0%)**. Colours are dominant RGB values in rendered JPEG crops. The score describes these five views at one location. Building colour at z18 already matched the reference. [Google reference](https://www.google.com/maps/@12.86477,77.56304,18z?hl=en&gl=in)

![Nagar Yatri lake and junction colours before and after the change](colour-comparison.jpg)

Public Site v9 serves application commit `b96f52d`. The served style matched the repository. One-step zoom, drag and reduced-motion selection passed on live WebGL and emulated Canvas.

## Map interaction

On Google Maps the zoom-in control advanced the Anjanapura reference from 16 to 17. A drag changed the centre while preserving zoom 17. Nagar Yatri retains those gesture conventions. Its stop selection and route fit now use screen travel to choose an easing duration between 180 and 600 milliseconds. Short selections settle quickly. Longer moves give the eye time to follow the destination. These timings are Nagar Yatri design choices. Reduced-motion mode skips the app's selection and route-fit travel and popup entrance effect.

Stop markers show a pointer on hover. Popups appear with a brief fade and movement; tapping empty space now dismisses the Canvas popup as well. The WebGL and emulated Canvas checks cover selecting Anjanapura while a route shape is loading, popup dismissal, direction changes and the Demo marker.

For the next pass, prioritize neighbourhood and cross-street label placement at zooms 13–18. Time pinch and interrupted pan gestures on a physical phone before adjusting gesture inertia.
