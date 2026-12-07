// Route badges describe the displayed route number. Service names come from the timetable.
const RouteBadges = (() => {
 const palette = {
  standard: { label: 'Other routes and unassigned buses', color: '#2563EB', ink: '#FFFFFF' },
  vajra: { label: 'V routes', color: '#059669', ink: '#050A12' },
  airport: { label: 'KIA airport routes', color: '#0284C7', ink: '#050A12' },
  feederOr500: { label: 'MF and 500-series routes', color: '#7C3AED', ink: '#FFFFFF' },
  kbsOrG: { label: 'KBS and G routes', color: '#EA580C', ink: '#050A12' }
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
