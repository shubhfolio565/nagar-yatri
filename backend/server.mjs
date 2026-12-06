import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createFleetCache} from './fleet.mjs';
import {fixture, timetable} from './fixture.mjs';

export function serveFleet(current) {
  return createServer(async (req, res) => {
    if (req.url?.split('?')[0] !== '/api/bengaluru/vehicles') {
      res.writeHead(404).end();
      return;
    }
    if (req.method !== 'GET') {
      res.writeHead(405, {Allow: 'GET'}).end();
      return;
    }
    const snapshot = await current();
    res.writeHead(snapshot.status === 'available' ? 200 : 503, {
      'Content-Type': 'application/json', 'Cache-Control': 'no-store',
    }).end(JSON.stringify(snapshot));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const file = process.argv[2];
  const read = file ? async () => JSON.parse(await readFile(file, 'utf8')) : fixture;
  const server = serveFleet(createFleetCache({read, timetable}));
  server.listen(Number(process.env.PORT ?? 8787), '127.0.0.1', () => {
    console.log('Test API: http://127.0.0.1:' + server.address().port + '/api/bengaluru/vehicles');
  });
}
