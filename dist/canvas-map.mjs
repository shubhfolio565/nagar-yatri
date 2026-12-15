import {Map, View, Overlay, Feature, VectorLayer, VectorSource, Point, LineString,
 Circle, Fill, Icon, Stroke, Style, Text, fromLonLat, apply} from './vendor/canvas-map.mjs';

// OpenLayers uses a 256-pixel world at zoom zero, MapLibre uses 512.
const zoomOffset = 1;
export async function createCanvasMap(target, onStop, motionDuration, onBackground) {
 const view = new View({center: fromLonLat([77.5946, 12.9716]), zoom: 12, maxZoom: 23, enableRotation: false});
 const map = new Map({target, view});
 for(const control of [...map.getControls().getArray()]){
  if(control.element?.classList.contains('ol-zoom'))map.removeControl(control);
 }
 const styleUrl = new URL('liberty.json', document.baseURI).href;
 const response = await fetch(styleUrl);
 if (!response.ok) throw Error('Map style unavailable');
 await apply(map, EnglishMapStyle(await response.json(), true), {styleUrl});
 // Compute display fields once per decoded vector feature. Several style layers
 // can share the same feature. Its source properties remain available.
 for (const layer of map.getAllLayers()) {
  if (layer.get('mapbox-source') !== 'openmaptiles') continue;
  const render = layer.getStyleFunction();
  layer.setStyle((feature, resolution) => {
   const p = feature.getProperties();
   if (!Object.hasOwn(p,'nyName')) {
    p.nyName = RiderNames.mapName(p);
    p.nyRef = RiderNames.mapText(p.ref);
    p.nyNumber = RiderNames.mapText(p.housenumber);
   }
   return render(feature,resolution);
  });
 }
 const route = new VectorSource(), network = new VectorSource();
 let routeStopIds = new Set();
 const casing = new Style({zIndex:0, stroke:new Stroke({color:'#fff', width:6, lineCap:'round', lineJoin:'round'})});
 const routeLine = new Style({zIndex:1, stroke: new Stroke({color: RouteBadges.palette.standard.color, width: 4})});
 const stopDot = (radius, color) => new Circle({radius, fill: new Fill({color: '#fff'}), stroke: new Stroke({color, width: 2})});
 const chevron = new Style({zIndex:2, image:new Icon({src:'vendor/route-chevron.png',scale:0.5})});
 const selectedStop = new Style({zIndex:3, image: stopDot(5, RouteBadges.palette.standard.color)});
 const focusDots=new globalThis.Map();
 function focusDot({color,terminal},zoom){
  const radius=terminal?6:Math.min(5,Math.max(2,Math.round(zoom-9)*.5+2));
  const key=color+radius;
  if(!focusDots.has(key)){
   const image=stopDot(radius,color);image.getStroke().setWidth(2.5);
   focusDots.set(key,new Style({zIndex:3,image}));
  }
  return focusDots.get(key);
 }
 const nearbyImage = new Icon({src: 'vendor/timetable-stop.png', scale: 0.5});
 const nearby = new Style({image: nearbyImage});
 const named = new Style({image: nearbyImage, text: new Text({font: '11px sans-serif', textAlign: 'left', offsetX: 11,
  fill: new Fill({color: '#476674'}), stroke: new Stroke({color: '#fff', width: 3})})});
 const routeLabel = new Style({text:named.getText().clone()});
 const nearbyLayer = new VectorLayer({className:'transit-overlay',source: network, minZoom: 14 + zoomOffset - 0.001, declutter: true,
  style(feature, resolution) {
   const onRoute = routeStopIds.has(feature.get('stopId'));
   if (view.getZoomForResolution(resolution) < 16 + zoomOffset) return onRoute ? undefined : nearby;
   const style = onRoute ? routeLabel : named;
   style.getText().setText(feature.get('name'));
   return style;
  }});
 function relight(){
  const paint=Daylight.stopPaint();
  for(const style of [named,routeLabel]){
   style.getText().getFill().setColor(paint['text-color']);
   style.getText().getStroke().setColor(paint['text-halo-color']);
  }
  nearbyLayer.changed();
 }
 relight();
 document.addEventListener('citylight',relight);
 map.addLayer(nearbyLayer);
 map.addLayer(new VectorLayer({className:'transit-overlay',source: route, style(feature, resolution) {
  const zoom = view.getZoomForResolution(resolution) - zoomOffset;
  if(feature.get('focusStop'))return focusDot(feature.get('focusStop'),zoom);
  if (zoom < 8 && !feature.get('focused')) return;
  if (feature.get('minZoom') !== undefined) {
   if (zoom < feature.get('minZoom')) return;
   chevron.getImage().setRotation(feature.get('bearing') * Math.PI / 180);
   return chevron;
  }
  if (!(feature.getGeometry() instanceof LineString)) {
   if (zoom < 11.5) return;
   const fraction = Math.min(1, (zoom - 11.5) / 2.5);
   const dot = selectedStop.getImage();
   const radius = 1.75 + 3.25 * fraction;
   if (dot.getRadius() !== radius) {
    dot.getStroke().setWidth(1 + fraction);
    dot.setRadius(radius);
   }
   return selectedStop;
  }
  routeLine.getStroke().setColor(feature.get('color') || RouteBadges.palette.standard.color);
  const width = feature.get('focused') ? 4 : zoom < 11 ? 1.5 + (zoom - 8) / 3 : Math.min(4, 2.5 + (zoom - 11) / 2);
  routeLine.getStroke().setWidth(width);
  casing.getStroke().setWidth(width + 2);
  return [casing, routeLine];
 }}));
 map.on('singleclick', event => {
  let id, nearest = 12.01;
  map.forEachFeatureAtPixel(event.pixel, f => {
   if (!f.get('stopId')) return;
   const p = map.getPixelFromCoordinate(f.getGeometry().getCoordinates());
   const d = Math.hypot(p[0] - event.pixel[0], p[1] - event.pixel[1]);
   if (d < nearest) { nearest = d; id = f.get('stopId'); }
  }, {hitTolerance: 12});
  if (id) onStop(id);
  else {popup.setPosition(undefined);onBackground()}
 });
 map.on('pointermove', event => {
  if (event.dragging || event.originalEvent.pointerType === 'touch') return;
  const stop = map.forEachFeatureAtPixel(event.pixel, f => f.get('stopId'), {hitTolerance: 5});
  target.style.cursor = stop ? 'pointer' : '';
 });
 const popup = new Overlay({positioning: 'bottom-center', offset: [0,-30]});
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
 let renderedWidth = 0, renderedHeight = 0;
 return {
  resize() {
   const width = target.clientWidth, height = target.clientHeight;
   if (!width || !height || (width === renderedWidth && height === renderedHeight)) return;
   renderedWidth = width;
   renderedHeight = height;
   map.updateSize();
   // Overlay positions use the last rendered frame. Flush once per size change
   // so a stop pin cannot stay at its old screen position after a sheet opens.
   map.renderSync();
  },
  project: point=>map.getPixelFromCoordinate(fromLonLat(point)),
  zoom: ()=>view.getZoom()-zoomOffset,
  onMove: fn=>map.on('moveend',fn),
  go: (point,zoom,duration)=>{view.cancelAnimations();view.animate({center:fromLonLat(point),zoom:zoom+zoomOffset,duration})},
  zoomBy: (delta,duration)=>{view.cancelAnimations();view.animate({zoom:view.getZoom()+delta,duration})},
  clearPopup() {popup.setPosition(undefined)},
  setNetwork(stops) {
   if (!network.isEmpty()) return;
   network.addFeatures(Object.entries(stops).map(([id,stop]) => feature(id,stop)));
  },
  fitBus(points,{top,right,bottom,left}){
   view.cancelAnimations();
   view.fit(new LineString(points.map(p=>fromLonLat(p))),{padding:[top,right,bottom,left],maxZoom:15+zoomOffset,duration:motionDuration(450)});
  },
  journey(segments){
   route.clear();
   for(const {points,color} of segments){
    const feature=new Feature(new LineString(points.map(p=>fromLonLat(p))));
    feature.set('color',color);feature.set('focused',true);
    route.addFeature(feature);
   }
  },
  draw(line, ids, stops, fitRoute, arrows, focus, fitInsets, routeColor=RouteBadges.palette.standard.color) {
   selectedStop.getImage().getStroke().setColor(routeColor);
   routeStopIds = new Set(ids);
   nearbyLayer.changed();
   route.clear();
   route.addFeatures(arrows.map(a=>new Feature({geometry:new Point(fromLonLat(a.point)), minZoom:a.minZoom, bearing:a.bearing})));
   route.addFeatures(ids.map((id,i)=>{
    const stop=feature(id,stops[id]);
    if(focus)stop.set('focusStop',focus.stopStyles[i]);
    return stop;
   }));
   const coordinates=line.length>=2 ? line : ids.map(id=>stops[id].slice(1));
   if(!coordinates.length)return;
   const path=new LineString(coordinates.map(point=>fromLonLat(point)));
   if(line.length>=2){
    const pathFeature=new Feature(path);
    pathFeature.set('color',focus?.color || routeColor);
    pathFeature.set('focused',Boolean(focus));
    route.addFeature(pathFeature);
   }
   if (fitRoute) {
    const [west,south,east,north] = path.getExtent();
    const distance = distanceInPixels([(west+east)/2,(south+north)/2]);
    view.cancelAnimations();
    const {top,right,bottom,left}=fitInsets;
    view.fit(path, {padding: [top,right,bottom,left], maxZoom: 16, duration: motionDuration(distance)});
   }
  },
  showStop([name,x,y], {top,right,bottom,left}) {
   const point = fromLonLat([x,y]);
   const label = document.createElement('span');
   label.className = 'canvas-popup';
   label.textContent = name;
   const close = document.createElement('button');
   close.type = 'button';
   close.className = 'canvas-popup-close';
   close.setAttribute('aria-label', 'Close stop details');
   close.textContent = '×';
   close.onclick = () => popup.setPosition(undefined);
   label.append(close);
   popup.setElement(label);
   popup.setPosition(point);
   view.cancelAnimations();
   const distance = distanceInPixels(point);
   const zoom = Math.max(view.getZoom(), 15 + zoomOffset);
   const resolution = view.getResolutionForZoom(zoom);
   const center = [point[0] - (left-right)*resolution/2, point[1] + (top-bottom)*resolution/2];
   view.animate({center, zoom, duration: motionDuration(distance)});
  },
  addPin(element, point) {
   const overlay = new Overlay({element, positioning:'bottom-center', position:fromLonLat(point), stopEvent:false});
   map.addOverlay(overlay);
   return {remove: () => map.removeOverlay(overlay)};
  },
  addVehicle(element, point) {
   const overlay = new Overlay({element, positioning:'center-center', position:fromLonLat(point)});
   map.addOverlay(overlay);
   return {remove: () => map.removeOverlay(overlay)};
  }
 };
}
