import http from 'node:http';

const API_URL = process.env.API_URL || 'http://localhost:4000';
const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL || '5000', 10);

async function fetchJson(url, method = 'GET', body = null) {
  const parsed = new URL(url);
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: parsed.hostname, port: parsed.port, path: parsed.pathname,
      method, headers: { 'Content-Type': 'application/json' }
    }, (res) => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch { resolve(d); } });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function processJobs() {
  try {
    const jobs = await fetchJson(`${API_URL}/api/jobs`);
    const pending = jobs.filter(j => j.status === 'pending');
    
    for (const job of pending) {
      console.log(`Processing job ${job.id}...`);
      // Simulate work
      await new Promise(r => setTimeout(r, 1000));
      await fetchJson(`${API_URL}/api/jobs/${job.id}`, 'PATCH', { status: 'completed', completedAt: new Date().toISOString() });
      console.log(`Job ${job.id} completed.`);
    }
  } catch (e) {
    console.error(`Worker error: ${e.message}`);
  }
}

// Health server
const healthServer = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'ok', service: 'worker', apiUrl: API_URL }));
});
healthServer.listen(parseInt(process.env.PORT || '4001', 10), '0.0.0.0');

console.log(`Worker started. Polling ${API_URL} every ${POLL_INTERVAL}ms`);
setInterval(processJobs, POLL_INTERVAL);
processJobs();
