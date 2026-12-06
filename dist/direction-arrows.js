// The two renderers share positions and bearings. A stop-to-stop approximation
// does not establish travel heading on a street, so only pass supplied shapes.
function routeArrows(shape, firstStop, lastStop) {
 if (!shape || shape.length < 2 || !firstStop || !lastStop) return [];
 const metersY = 111195;
 const metersX = metersY * Math.cos(firstStop[2] * Math.PI / 180);
 const close = (point, stop) => Math.hypot((point[0]-stop[1])*metersX, (point[1]-stop[2])*metersY) <= 75;
 const first = shape[0], last = shape[shape.length-1];
 const forward = close(first,firstStop) && close(last,lastStop);
 const reverse = close(last,firstStop) && close(first,lastStop);
 if (forward === reverse) return [];
 const points = forward ? shape : shape.slice().reverse();
 const arrows = [];
 let traveled = 0, next = 30;
 for (let i=1; i<points.length; i++) {
  const [x,y] = points[i-1], dx = points[i][0]-x, dy = points[i][1]-y;
  const length = Math.hypot(dx*metersX,dy*metersY);
  while (next <= traveled + length && length > 0) {
   const fraction = (next-traveled)/length;
   const index = arrows.length;
   const minZoom = index%16===0 ? 13 : index%8===0 ? 14 : index%4===0 ? 15 : index%2===0 ? 16 : 17;
   arrows.push({
    point: [x+dx*fraction,y+dy*fraction],
    bearing: (Math.atan2(dx*metersX,dy*metersY)*180/Math.PI+360)%360,
    minZoom
   });
   next += 60;
  }
  traveled += length;
 }
 return arrows;
}
