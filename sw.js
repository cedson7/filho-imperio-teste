// Monta index.wasm e index.pck a partir de partes menores que 25 MB
// (limite de arquivo do Cloudflare Pages e do upload web do GitHub).
const PARTS = {
  'index.wasm': { count: 3, type: 'application/wasm' },
  'index.pck': { count: 3, type: 'application/octet-stream' },
};
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  const name = new URL(e.request.url).pathname.split('/').pop();
  const info = PARTS[name];
  if (!info) return;
  e.respondWith((async () => {
    const chunks = [];
    let total = 0;
    for (let i = 0; i < info.count; i++) {
      const part = name + '.part' + String(i).padStart(2, '0');
      const res = await fetch(part);
      if (!res.ok) return new Response('parte faltando: ' + part, { status: 502 });
      const buf = await res.arrayBuffer();
      chunks.push(buf); total += buf.byteLength;
    }
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) { out.set(new Uint8Array(c), off); off += c.byteLength; }
    return new Response(out, { headers: { 'Content-Type': info.type, 'Content-Length': String(total) } });
  })());
});
