// Source-provided proper names, codes and headsigns may use Latin letters with
// diacritics. A spelling is never derived by dropping an unfamiliar script.
const RiderNames = (() => {
 const letters = /^[\p{Script=Latin}\u0300-\u036f0-9 '\u2019.,&()\[\]/:+_#\u2010-\u2014-]+$/u;
 function sourceText(value, fallback = '') {
  const name = typeof value === 'string' ? value.trim().normalize('NFC') : '';
  return name && letters.test(name) && /[\p{Script=Latin}0-9]/u.test(name) ? name : fallback;
 }
 function mapText(value) {
  const name = sourceText(String(value ?? ''));
  return name.length <= 96 ? name : '';
 }
 function mapName(p) {
  const spelling = p.name === p.name_en ? p.name : '';
  return mapText(p['name:en']) || mapText(p['name:latin']) || mapText(spelling);
 }
 function timetable(routes, stops) {
  const displayStops = Object.fromEntries(Object.entries(stops).map(([id, [name,lon,lat]]) =>
   [id, [sourceText(name, 'Bus stop'), lon, lat]]));
  const displayRoutes = routes.map(([name,head,ids,routeId,shape]) => [
   sourceText(name, 'Unnamed route'), sourceText(head, 'Destination unavailable'), ids, routeId, shape
  ]);
  return {stops:displayStops, routes:displayRoutes};
 }
 return {sourceText, mapText, mapName, timetable};
})();
if (typeof module !== 'undefined') module.exports = RiderNames;
