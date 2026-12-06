import {Map, View, Overlay, Feature, VectorLayer, VectorSource, Point, LineString,
 Circle, Fill, Icon, Stroke, Style, Text, fromLonLat, apply} from './vendor/canvas-map.mjs';

// OpenLayers uses a 256-pixel world at zoom zero, MapLibre uses 512.
const zoomOffset = 1;
export async function createCanvasMap(target, onStop, motionDuration) {
 const view = new View({center: fromLonLat([77.5946, 12.9716]), zoom: 12, maxZoom: 23, enableRotation: false});
 const map = new Map({target, view});
 await apply(map, 'liberty.json');
 const route = new VectorSource(), network = new VectorSource();
 const routeLine = new Style({stroke: new Stroke({color: '#116c59', width: 4})});
 const stopDot = (radius, color) => new Circle({radius, fill: new Fill({color: '#fff'}), stroke: new Stroke({color, width: 2})});
 const selectedStop = new Style({image: stopDot(4, '#126951')});
 const nearbyImage = new Icon({src: 'vendor/bus-stop.png', scale: 0.72});
 const nearby = new Style({image: nearbyImage});
 const named = new Style({image: nearbyImage, text: new Text({font: '11px sans-serif', offsetY: -10,
  fill: new Fill({color: '#476674'}), stroke: new Stroke({color: '#fff', width: 3})})});
 map.addLayer(new VectorLayer({source: network, minZoom: 14 + zoomOffset - 0.001, declutter: true,
  style(feature, resolution) {
   if (view.getZoomForResolution(resolution) < 16 + zoomOffset) return nearby;
   named.getText().setText(feature.get('name'));
   return named;
  }}));
 map.addLayer(new VectorLayer({source: route, style(feature, resolution) {
  const zoom = view.getZoomForResolution(resolution) - zoomOffset;
  if (zoom < 8) return;
  if (!(feature.getGeometry() instanceof LineString)) return zoom >= 11.5 ? selectedStop : undefined;
  const width = zoom < 11 ? 1.5 + (zoom - 8) / 3 : Math.min(4, 2.5 + (zoom - 11) / 2);
  routeLine.getStroke().setWidth(width);
  return routeLine;
 }}));
 map.on('singleclick', event => {
  const id = map.forEachFeatureAtPixel(event.pixel, f => f.get('stopId'), {hitTolerance: 5});
  if (id) onStop(id);
  else popup.setPosition(undefined);
 });
 map.on('pointermove', event => {
  if (event.dragging || event.originalEvent.pointerType === 'touch') return;
  const stop = map.forEachFeatureAtPixel(event.pixel, f => f.get('stopId'), {hitTolerance: 5});
  target.style.cursor = stop ? 'pointer' : '';
 });
 const popup = new Overlay({positioning: 'bottom-center', offset: [0,-8]});
 map.on('moveend', () => {
  if (view.getZoom() < 14 + zoomOffset) popup.setPosition(undefined);
 });
 map.addOverlay(popup);
 function distanceInPixels(point) {
  const origin = view.getCenter();
  return Math.hypot(point[0]-origin[0], point[1]-origin[1]) / view.getResolution();
 }
 function feature(id, [name,x,y]) {
  return new Feature({geometry: new Point(fromLonLat([x,y])), stopId: id, name});
 }
 return {
  setNetwork(stops) {
   if (!network.isEmpty()) return;
   network.addFeatures(Object.entries(stops).map(([id,stop]) => feature(id,stop)));
  },
  draw(line, ids, stops, fitRoute) {
   route.clear();
   popup.setPosition(undefined);
   route.addFeatures(ids.map(id => feature(id, stops[id])));
   if (line.length < 2) return;
   const path = new LineString(line.map(p => fromLonLat(p)));
   route.addFeature(new Feature(path));
   if (fitRoute) {
    const [west,south,east,north] = path.getExtent();
    const distance = distanceInPixels([(west+east)/2,(south+north)/2]);
    view.cancelAnimations();
    view.fit(path, {padding: [48,48,48,48], maxZoom: 16, duration: motionDuration(distance)});
   }
  },
  showStop([name,x,y]) {
   const point = fromLonLat([x,y]);
   const label = document.createElement('span');
   label.className = 'canvas-popup';
   label.textContent = name;
   popup.setElement(label);
   popup.setPosition(point);
   view.cancelAnimations();
   const distance = distanceInPixels(point);
   view.animate({center: point, zoom: Math.max(view.getZoom(), 15 + zoomOffset), duration: motionDuration(distance)});
  },
  addVehicle(element, point) {
   const overlay = new Overlay({element, positioning:'center-center', position:fromLonLat(point)});
   map.addOverlay(overlay);
   return {remove: () => map.removeOverlay(overlay)};
  }
 };
}
