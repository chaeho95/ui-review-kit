import { once } from 'node:events';
import { createServer } from 'node:http';

const fixed = process.argv.includes('--fixed');
const host = '127.0.0.1';
const servers = [];

for (const [label, port, width] of [
  ['Base', 4173, '100%'],
  ['Head', 4174, fixed ? '100%' : '520px'],
]) {
  const server = createServer((req, res) => {
    if (req.url !== '/') {
      res.writeHead(req.url === '/favicon.ico' ? 204 : 404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(`<!doctype html>
      <html lang="en">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Order summary</title>
        <style>
          body { margin: 0; font: 18px system-ui; color: #19312e; }
          main { box-sizing: border-box; width: ${width}; background: #d7f3eb; padding: 20px;
                 display: flex; justify-content: space-between; }
        </style>
        <main>
          <strong>Order summary</strong>
          Total $24.00
        </main>
      </html>`);
  });

  try {
    server.listen(port, host);
    await once(server, 'listening');
    servers.push(server);
    console.log(`${label}  http://${host}:${port}/`);
  } catch (error) {
    for (const active of servers) active.close();
    console.error(
      `Cannot start ${label} on ${host}:${port} (${error.code}). Check the port and retry.`,
    );
    process.exitCode = 1;
    break;
  }
}

if (servers.length === 2) {
  console.log(fixed ? 'Both totals fit the screen.' : 'At 375px the head total is off screen.');
  console.log('Keep this terminal open. Press Ctrl+C to stop both servers.');
}
