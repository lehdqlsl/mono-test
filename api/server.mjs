import http from 'node:http';

const PORT = parseInt(process.env.PORT || '4000', 10);
const jobs = [];

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  if (req.url === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ status: 'ok', service: 'api', jobs: jobs.length }));
  }

  if (req.method === 'POST' && req.url === '/api/jobs') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      const job = { id: Date.now().toString(36), data: body, status: 'pending', created: new Date().toISOString() };
      jobs.push(job);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(job));
    });
    return;
  }

  if (req.url === '/api/jobs') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(jobs.slice(-20)));
  }

  if (req.url?.startsWith('/api/jobs/') && req.method === 'PATCH') {
    const id = req.url.split('/')[3];
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      const job = jobs.find(j => j.id === id);
      if (!job) { res.writeHead(404); return res.end('Not found'); }
      const update = JSON.parse(body);
      Object.assign(job, update);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(job));
    });
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => console.log(`API running on :${PORT}`));
