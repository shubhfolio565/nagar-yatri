// Both rendering engines implement the MapLibre expression language. It has no
// Unicode-script predicate; construct bounded, short-circuiting character checks
// once when loading the style. Suppress exceptionally long basemap labels.
const EnglishMapStyle = (() => {
 let alphabet = "0123456789 '’.,&()[]/:+_#‐‑‒–—-";
 for (let cp = 65; cp <= 0x1eff; cp++) {
  const letter = String.fromCharCode(cp);
  if (/\p{Script=Latin}/u.test(letter)) alphabet += letter;
 }
 function usable(value) {
  let tail = true;
  for (let start = 88; start >= 0; start -= 8) {
   const checks = [];
   for (let pos = start; pos < start+8; pos++) {
    checks.push(['in',['slice',value,pos,pos+1],['var','alphabet']]);
   }
   tail = ['all',...checks,['any',['<=',['length',value],start+8],tail]];
  }
  return ['all',['>', ['length',value],0],['<=',['length',value],96],tail];
 }
 function named() {
  const english = ['var','english'], latin = ['var','latin'];
  return ['let','alphabet',alphabet,
   'english',['to-string',['get','name:en']],
   'latin',['to-string',['case',['!=',['to-string',['get','name:latin']],''],['get','name:latin'],
    ['==',['get','name'],['get','name_en']],['get','name'],'']],
   ['case',usable(english),english,usable(latin),latin,'']];
 }
 function checked(expr) {
  return ['let','alphabet',alphabet,'candidate',expr,
   ['case',usable(['var','candidate']),['var','candidate'],'']];
 }
 return (style, canvas = false) => {
  const name = canvas ? ['get','nyName'] : named();
  for (const layer of style.layers) {
   const label = layer.layout?.['text-field'];
   if (!label || layer.source !== 'openmaptiles') continue;
   // Tiles may contain roads without a signed route reference.
   if(layer.filter && ['highway-shield-non-us','highway-shield-us-interstate','road_shield_us'].includes(layer.id)){
    layer.filter=['all',['==',['typeof',['get','ref_length']],'number'],layer.filter];
   }
   if (layer.id === 'minor-road-names-nearby') label[2] = name;
   else if (['address-numbers','highway-shield-non-us','highway-shield-us-interstate','road_shield_us'].includes(layer.id)) {
    if (canvas) {
     const safeRef = node => Array.isArray(node)
      ? (node[0] === 'get' && node[1] === 'ref' ? ['get','nyRef'] : node.map(safeRef)) : node;
     layer.layout['text-field'] = layer.id === 'address-numbers' ? ['get','nyNumber'] : safeRef(label);
    } else layer.layout['text-field'] = checked(label);
   } else layer.layout['text-field'] = name;
  }
  return style;
 };
})();
if (typeof module !== 'undefined') module.exports = EnglishMapStyle;
