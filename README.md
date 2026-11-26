# iOS SimBridge — Remote Simulator Mirror & Element Inspector

Struktur proyek siap pakai untuk dibuka di **Visual Studio Code**:

```text
ios-simbridge/
├── frontend/
│   └── index.html          # Aplikasi Web Inspector (bisa dibuka langsung di browser / deploy ke Netlify/Vercel)
├── macos-bridge/
│   ├── bridge.js           # Server Proxy Node.js untuk WebDriverAgent (port 8100 & 9100) + Token Auth
│   └── package.json        # Konfigurasi dependensi Node.js
└── README.md               # Panduan menjalankan proyek
```

## Cara Menjalankan di Visual Studio Code

1. **Ekstrak file arsip** ini ke folder kerja Anda, lalu klik kanan folder `ios-simbridge` dan pilih **Open with Code** (atau jalankan `code .` di terminal).
2. **Mencoba Frontend (Windows / macOS / Linux):**
   - Instal ekstensi **Live Server** di Visual Studio Code, lalu klik kanan `frontend/index.html` → **Open with Live Server**.
   - Anda bisa langsung menguji mode simulasi interaktif tanpa perlu macOS.
3. **Menjalankan Server Bridge di macOS:**
   - Buka terminal pada folder `macos-bridge/`:
     ```bash
     npm install
     BRIDGE_TOKEN="token-rahasia-qa-2026" npm start
     ```
   - Ekspos ke internet via Cloudflare Tunnel:
     ```bash
     cloudflared tunnel --url http://localhost:3001
     ```
   - Masukkan URL Cloudflare Tunnel dan `BRIDGE_TOKEN` pada aplikasi web di tab **Live macOS Host**.
