/**
 * SerpAPI proxy — Render.com deployment
 * Forwards /api/news?q=...&engine=... to SerpAPI with CORS headers.
 */
const http  = require('http');
const https = require('https');

const SERP_KEY = process.env.SERP_KEY || 'eeb8d80a8a6eb0afd257f5ac349783af1b3d5c88d53f3a8eb48fb0e24de2bc1f';
const PORT     = process.env.PORT || 3002;

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  // Health check
  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  if (url.pathname !== '/api/news') {
    res.writeHead(404); res.end('Not found'); return;
  }

  const q      = url.searchParams.get('q') || '';
  const num    = url.searchParams.get('num') || '20';
  const engine = url.searchParams.get('engine') || 'google_news';
  const serpUrl = `https://serpapi.com/search.json?engine=${engine}&q=${encodeURIComponent(q)}&num=${num}&api_key=${SERP_KEY}`;

  https.get(serpUrl, serpRes => {
    let body = '';
    serpRes.on('data', chunk => body += chunk);
    serpRes.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(body);
    });
  }).on('error', err => {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: err.message }));
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`SerpAPI proxy listening on port ${PORT}`);
});
