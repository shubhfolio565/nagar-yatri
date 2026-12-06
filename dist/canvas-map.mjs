import {Map, View, Overlay, Feature, VectorLayer, VectorSource, Point, LineString,
 Circle, Fill, Icon, Stroke, Style, Text, fromLonLat, apply} from './vendor/canvas-map.mjs';

// OpenLayers uses a 256-pixel world at zoom zero, MapLibre uses 512.
const zoomOffset = 1;
export async function createCanvasMap(target, onStop) {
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
 map.addLayer(new VectorLayer({source: route, style: feature => feature.getGeometry() instanceof LineString ? routeLine : selectedStop}));
 map.on('singleclick', event => {
  const id = map.forEachFeatureAtPixel(event.pixel, f => f.get('stopId'), {hitTolerance: 5});
  if (id) onStop(id);
 });
 const popup = new Overlay({positioning: 'bottom-center', offset: [0,-8]});
 const vehicle = new Overlay({positioning: 'center-center'});
 map.on('moveend', () => {
  if (view.getZoom() < 14 + zoomOffset) popup.setPosition(undefined);
 });
 map.addOverlay(popup);
 map.addOverlay(vehicle);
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
   if (fitRoute) view.fit(path, {padding: [48,48,48,48], maxZoom: 16, duration: 350});
  },
  showStop([name,x,y]) {
   const point = fromLonLat([x,y]);
   const label = document.createElement('span');
   label.className = 'canvas-popup';
   label.textContent = name;
   popup.setElement(label);
   popup.setPosition(point);
   view.cancelAnimations();
   view.animate({center: point, zoom: Math.max(view.getZoom(), 15 + zoomOffset), duration: 250});
  },
  setVehicle(element, point) {
   vehicle.setElement(element);
   vehicle.setPosition(point && fromLonLat(point));
  }
 };
}
