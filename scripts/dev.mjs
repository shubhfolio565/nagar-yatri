// Development only. Serve the same public files and Worker routes as Sites.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import worker from '../backend/site-worker.mjs';
const root=resolve('dist');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.pbf':'application/x-protobuf'};
const ASSETS={async fetch(request){
 const path=decodeURIComponent(new URL(request.url).pathname);
 const file=resolve(root,'.'+(path==='/'?'/index.html':path));
 if(!file.startsWith(root+sep))return new Response(null,{status:404});
 const bytes=await readFile(file);
 const headers={'Content-Type':types[extname(file)]||'application/octet-stream'};
 if(bytes[0]===31 && bytes[1]===139)headers['Content-Encoding']='gzip';
 return new Response(bytes,{headers});
}};
const port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||3000;
http.createServer(async (req,res)=>{
 try{
  const response=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method}),{ASSETS});
  res.writeHead(response.status,Object.fromEntries(response.headers)).end(Buffer.from(response.body?await response.arrayBuffer():[]));
 }catch(error){
  if(error instanceof URIError){res.writeHead(400).end();return}
  if(error.code==='ENOENT'||error.code==='EISDIR'||error.code==='ENOTDIR'){
   res.writeHead(404).end();
   return;
  }
  console.error('Development request failed',error);
  res.writeHead(500).end();
 }
}).listen(port,'0.0.0.0',()=>console.log('Development map on port',port));
