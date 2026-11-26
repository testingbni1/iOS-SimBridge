const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();

// ==========================================
// KONFIGURASI SERVER & TARGET WDA
// ==========================================
const PORT = process.env.PORT || 3001;
const WDA_API_TARGET = process.env.WDA_API_TARGET || 'http://127.0.0.1:8100';
const WDA_STREAM_TARGET = process.env.WDA_STREAM_TARGET || 'http://127.0.0.1:9100';

// Gunakan token dari environment variable, atau buat otomatis saat dijalankan
const BRIDGE_TOKEN =
  process.env.BRIDGE_TOKEN || crypto.randomBytes(16).toString('hex');

// ==========================================
// 1. KONFIGURASI CORS (UNTUK WEBSITE PUBLIK)
// ==========================================
const corsOptions = {
  origin: '*', // Ganti dengan domain spesifik jika ingin lebih ketat (mis. 'https://app-anda.netlify.app')
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-bridge-token'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// ==========================================
// 2. MIDDLEWARE AUTENTIKASI TOKEN
// ==========================================
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : null;
  const customHeaderToken = req.headers['x-bridge-token'];
  const queryToken = req.query.token;

  const providedToken = bearerToken || customHeaderToken || queryToken;

  if (!providedToken || providedToken !== BRIDGE_TOKEN) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Token bridge tidak valid atau tidak disertakan.',
    });
  }

  // Hapus parameter ?token dari URL agar tidak diteruskan ke WebDriverAgent
  if (queryToken) {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    parsedUrl.searchParams.delete('token');
    req.url = parsedUrl.pathname + parsedUrl.search;
  }

  next();
}

app.use(authenticateToken);

// ==========================================
// 3. ENDPOINT CEK KONEKSI BRIDGE
// ==========================================
app.get('/bridge-health', (req, res) => {
  res.json({
    status: 'connected',
    message: 'macOS Simulator Bridge aktif dan terautentikasi.',
    targets: {
      wdaApi: WDA_API_TARGET,
      wdaStream: WDA_STREAM_TARGET,
    },
  });
});

// ==========================================
// 4. PROXY MJPEG STREAM (PORT 9100)
// ==========================================
const streamProxy = createProxyMiddleware({
  target: WDA_STREAM_TARGET,
  changeOrigin: true,
  ws: false,
  on: {
    error: (err, req, res) => {
      console.error('[Stream Proxy Error]:', err.message);
      if (res && !res.headersSent) {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: 'Bad Gateway',
            message: 'Gagal terhubung ke WDA MJPEG Stream (port 9100). Pastikan WebDriverAgent berjalan.',
          })
        );
      }
    },
  },
});

app.use('/stream', streamProxy);

// ==========================================
// 5. PROXY WEBDRIVERAGENT API (PORT 8100)
// ==========================================
const wdaApiProxy = createProxyMiddleware({
  target: WDA_API_TARGET,
  changeOrigin: true,
  on: {
    error: (err, req, res) => {
      console.error('[WDA API Proxy Error]:', err.message);
      if (res && !res.headersSent) {
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: 'Bad Gateway',
            message: 'Gagal terhubung ke WebDriverAgent API (port 8100). Pastikan WDA aktif.',
          })
        );
      }
    },
  },
});

app.use('/', wdaApiProxy);

// ==========================================
// JALANKAN SERVER
// ==========================================
app.listen(PORT, '0.0.0.0', () => {
  console.log('====================================================');
  console.log(`🚀 iOS SimBridge berjalan di http://localhost:${PORT}`);
  console.log(`🔑 BRIDGE TOKEN : ${BRIDGE_TOKEN}`);
  console.log('----------------------------------------------------');
  console.log(`📡 WDA API Proxy    -> ${WDA_API_TARGET}`);
  console.log(`🎥 WDA Stream Proxy -> ${WDA_STREAM_TARGET} (via /stream)`);
  console.log('====================================================');
});
