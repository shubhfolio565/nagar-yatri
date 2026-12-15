// Route badges describe the displayed route number. Service names come from the timetable.
const RouteBadges = (() => {
 const palette = {
  standard: { label: 'Other routes and unassigned buses', color: '#315F80', ink: '#FFFFFF' },
  vajra: { label: 'V routes', color: '#247054', ink: '#FFFFFF' },
  airport: { label: 'KIA airport routes', color: '#096883', ink: '#FFFFFF' },
  feederOr500: { label: 'MF and 500-series routes', color: '#705291', ink: '#FFFFFF' },
  kbsOrG: { label: 'KBS and G routes', color: '#A34928', ink: '#FFFFFF' }
 };
 function forRoute(number) {
  const route = String(number ?? '').trim().toUpperCase();
  if (/^KIA[\s-]*\d/.test(route)) return palette.airport;
  if (/^V[\s-]*\d/.test(route)) return palette.vajra;
  if (/^(?:MF[\s-]*\d|500(?:$|[\sA-Z-]))/.test(route)) return palette.feederOr500;
  if (/^(?:KBS|G)[\s-]*\d/.test(route)) return palette.kbsOrG;
  return palette.standard;
 }
 function apply(element,badge){
  element.style.setProperty('--badge-fill',badge.color);
  element.style.setProperty('--badge-ink',badge.ink);
 }
 return { palette, forRoute, apply };
})();
if (typeof module !== 'undefined') module.exports = RouteBadges;
