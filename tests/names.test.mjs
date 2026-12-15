import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import names from '../dist/names.js';
import prepareStyle from '../dist/map-names.js';

test('timetable preserves IDs, direction joins, duplicate stops and source records', () => {
 const raw = {east:['Hebbaḷa',77,13],west:['Hebbaḷa',77.001,13],other:['ಬೆಂಗಳೂರು',78,12],missing:[null,78,13]};
 const routes = [['500-D','ಕೆಂಪೇಗೌಡ',['east','west'],'id','shape'],['KIA-8','Kempegowda',['other'],'id2','shape2']];
 const result = names.timetable(routes,raw);
 assert.deepEqual(result.stops, {...raw,other:['Bus stop',78,12],missing:['Bus stop',78,13]});
 assert.equal(raw.other[0],'ಬೆಂಗಳೂರು');
 assert.deepEqual(result.routes, [['500-D','Destination unavailable',['east','west'],'id','shape'],routes[1]]);
 for(const invalid of ['Station ನಿಲ್ದಾಣ','北京', 'Stopಿ','---','','\u202e500-D',undefined]) assert.equal(names.sourceText(invalid),'');
});

test('all names in the shipped timetable have a permitted display spelling', () => {
 const read = name => JSON.parse(readFileSync(new URL('../dist/data/'+name+'.json',import.meta.url)));
 for(const [name] of Object.values(read('stops'))) assert.ok(names.sourceText(name));
 for(const [route,head] of read('routes')) {assert.ok(names.sourceText(route));assert.ok(names.sourceText(head));}
});

test('both renderers apply the same provider-expression policy to each vector text layer', () => {
 const style=prepareStyle(JSON.parse(readFileSync(new URL('../dist/liberty.json', import.meta.url))));
 for(const layer of style.layers.filter(l=>l.source==='openmaptiles' && l.layout?.['text-field'])) {
  assert.match(JSON.stringify(layer.layout['text-field']),/"alphabet"/, layer.id);
 }
});

test('provider precedence handles missing fields, local-only and mixed tags', () => {
 for (const [props,expected] of [
  [{'name:en':'Silk Board','name:latin':'Other'},'Silk Board'],
  [{'name:en':'Central ಬೆಂಗಳೂರು','name:latin':'Hebbaḷa'},'Hebbaḷa'],
  [{name:'Anjanapura',name_en:'Anjanapura'},'Anjanapura'],
  [{name:'ಬೆಂಗಳೂರು'},''], [{'name:en':'ಮೆಟ್ರೋ'},''], [{},'']
 ]) assert.equal(names.mapName(props),expected);
});

test('both maps reject missing road reference lengths before numeric comparisons',()=>{
 for (const canvas of [false,true]){
  const style=prepareStyle(JSON.parse(readFileSync(new URL('../dist/liberty.json',import.meta.url))),canvas);
  const shields=style.layers.filter(l=>l.id.includes('shield'));
  assert.equal(shields.length,3);
  for(const layer of shields)assert.deepEqual(layer.filter[1],['==',['typeof',['get','ref_length']],'number']);
 }
});
