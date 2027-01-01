const http = require('http');
const os = require('os');

const PORT = process.env.PORT || 3000;

async function probe(url, timeoutMs = 8000) {
  const started = Date.now();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    const text = (await res.text()).trim();
    let body = text;
    try { body = JSON.parse(text); } catch {}
    return { url, status: res.status, ms: Date.now() - started, body };
  } catch (err) {
    return { url, ms: Date.now() - started, error: String(err && err.cause ? err.cause.message || err.cause : err) };
  }
}

const server = http.createServer(async (req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'text/plain' });
    return res.end('ok');
  }
  const [ipv4, ipv6] = await Promise.all([
    probe('https://api4.ipify.org?format=json'),
    probe('https://api6.ipify.org?format=json'),
  ]);
  const v4 = ipv4.body && ipv4.body.ip;
  const v6 = ipv6.body && ipv6.body.ip;
  const [geo4, geo6] = await Promise.all([
    v4 ? probe(`https://ipwho.is/${v4}`) : Promise.resolve(null),
    v6 ? probe(`https://ipwho.is/${v6}`) : Promise.resolve(null),
  ]);
  const out = {
    service: 'deployvera-ip-probe',
    time_utc: new Date().toISOString(),
    hostname: os.hostname(),
    platform: `${os.platform()} ${os.arch()}`,
    node: process.version,
    uptime_s: Math.round(process.uptime()),
    egress_ipv4: ipv4,
    egress_ipv6: ipv6,
    egress_ipv4_geo_asn: geo4,
    egress_ipv6_geo_asn: geo6,
    inbound: {
      remote_address: req.socket.remoteAddress,
      x_forwarded_for: req.headers['x-forwarded-for'] || null,
      host: req.headers.host || null,
    },
  };
  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(out, null, 2));
});

server.listen(PORT, '0.0.0.0', () => console.log(`listening on 0.0.0.0:${PORT}`));
