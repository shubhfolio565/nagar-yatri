// Adult single-ticket estimates only. Build paired GTFS shards with scripts/build_fares.py.
const Fare = (() => {
 const cache = new Map();
 function validDate(day) {
  if(!Number.isInteger(day) || day<10000101 || day>99991231)return false;
  const month=Math.floor(day/100)%100;
  const date=new Date(Date.UTC(Math.floor(day/10000),month-1,day%100));
  return date.getUTCMonth()+1===month && date.getUTCDate()===day%100;
 }
 function lookup(shard,idx,route,a,b,dateYYYYMMDD) {
  const day=typeof dateYYYYMMDD==='string' && /^\d{8}$/.test(dateYYYYMMDD)?Number(dateYYYYMMDD):dateYYYYMMDD;
  if(!Number.isInteger(idx) || idx<0 || !validDate(day) || !validDate(shard?.start) ||
     !validDate(shard?.end) || day<shard.start || day>shard.end)return null;
  const record=shard.patterns?.[idx],ids=route?.[2];
  if(!Array.isArray(ids) || !Array.isArray(record) || record[0]!==route[3] || record[1]!==route[4] ||
     !Array.isArray(record[2]) || record[2].length!==ids.length || ids.some((id,i)=>id!==record[2][i]))return null;
  const n=ids.length;
  if(!Number.isInteger(a) || !Number.isInteger(b) || a<0 || a>=b || b>=n ||
     typeof record[3]!=='string' || !Array.isArray(shard.prices))return null;
  // Only the upper triangle is stored, row a contains entries for b = a+1 … n-1.
  let data;
  try{data=atob(record[3])}catch{return null}
  if(data.length!==n*(n-1)/2)return null;
  const code=data.charCodeAt(a*(2*n-a-1)/2+b-a-1),price=shard.prices[code];
  return code && Number.isSafeInteger(price) && price>=0 ? price : null;
 }
 async function estimate(idx,route,a,b,dateYYYYMMDD) {
  if(!Number.isInteger(idx) || idx<0)return null;
  const key=idx%32;
  if(!cache.has(key)){
   cache.set(key,Promise.resolve().then(()=>json('data/fares/'+key+'.json'))
    .catch(()=>{cache.delete(key);return null}));
  }
  return lookup(await cache.get(key),idx,route,a,b,dateYYYYMMDD);
 }
 return {lookup,estimate};
})();
if(typeof module!=='undefined')module.exports=Fare;
