# TicketMu - Platform Pembelian Tiket Acara

Platform pembelian tiket acara berbasis web yang memudahkan pengguna untuk memesan tiket konser, festival, pameran, dan pertandingan olahraga.

![Tech Stack](https://img.shields.io/badge/Vue.js-3.5-4FC08D?logo=vue.js)
![Tech Stack](https://img.shields.io/badge/Vite-8.0-646CFF?logo=vite)
![Tech Stack](https://img.shields.io/badge/TailwindCSS-4.0-06B6D4?logo=tailwindcss)
![Tech Stack](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase)

## Kelompok 20 - Sistem Manajemen Basis Data 
1. Mohammad Khirz El Jausyan ok
2. Athaya Khairani Adi
3. Muhammad Arifin Umasangadji
4. Andi Abdul Malik Imaduddien

---

## Fitur

### Tahap 1 (Current)
Katalog event dengan filter kategori  
 Pencarian event  
 Detail event dan pilihan tiket  
 Keranjang belanja tiket  
 Form pemesanan  
 Konfirmasi pesanan  

### Tahap 2 (Coming Soon)
Pembatalan pesanan (Cancellation)  
Pengembalian dana (Refund)  
Admin panel  
Dashboard analytics  

## Tech Stack

- **Frontend**: Vue 3 (Composition API) + Vite
- **Styling**: TailwindCSS dengan tema ungu
- **Backend**: Supabase (BaaS)
- **Database**: PostgreSQL (Supabase)
- **State Management**: Vue Composition API + Reactive

## Struktur Proyek

```
TicketMu/
├── database/
│   └── schema.sql           # Database schema & sample data
├── frontend/
│   ├── src/
│   │   ├── lib/
│   │   │   └── supabase.js  # Supabase client
│   │   ├── pages/
│   │   │   └── Home.vue     # Main page
│   │   ├── App.vue          # Root component
│   │   ├── main.js
│   │   └── style.css        # Tailwind imports
│   ├── .env.example         # Environment template
│   ├── tailwind.config.js   # Tailwind config (purple theme)
│   └── package.json
├── GUIDE.md                 # Setup guide lengkap
├── SOAL.md                  # Studi kasus
└── README.md                # This file
```

## Quick Start

### 1. Setup Database di Supabase

1. Buat project baru di [supabase.com](https://supabase.com)
2. Buka SQL Editor di dashboard Supabase
3. Copy & paste isi file `database/schema.sql`
4. Jalankan SQL script
5. Copy **Project URL** dan **Anon Key** dari Settings > API

### 2. Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Setup environment variables
cp .env.example .env

# Edit .env dan isi dengan credentials Supabase Anda:
# VITE_SUPABASE_URL=https://xxx.supabase.co
# VITE_SUPABASE_ANON_KEY=your_anon_key_here

# Run development server
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173`

## Database Schema

### Tabel-tabel:

1. **users** - Data pembeli
2. **events** - Data acara/event  
3. **tickets** - Jenis tiket per event (VIP, Regular, dll)
4. **orders** - Header pesanan
5. **order_details** - Detail item pesanan

### Relasi:
```
users (1) → (N) orders
events (1) → (N) tickets
orders (1) → (N) order_details
tickets (1) → (N) order_details
```

## Design System

**Tema**: Purple/Ungu

```
Primary: Purple 600 (#9333ea)
Gradient: Purple 50 → Purple 100
Background: White + Purple tint
Accent: Purple 700-900
```

## User Flow

```
1. Browse Events → 2. Pilih Event → 3. Pilih Tiket → 4. Input Data → 5. Konfirmasi → 6. Success
```

## Sample Data

Database sudah include 4 sample events:
- **Konser Sheila On 7 Tour 2026** (3 jenis tiket)
- **Java Jazz Festival 2026** (2 jenis tiket)
- **Indonesia Tech Expo 2026** (2 jenis tiket)
- **Final Piala Presiden 2026** (3 jenis tiket)

## Environment Variables

File `.env` di folder `frontend/`:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**JANGAN commit file `.env` ke git!**

## Development

```bash
# Development server
npm run dev

# Build production
npm run build

# Preview production build
npm run preview
```

## Troubleshooting

### Error: "Supabase client not configured"
- Pastikan file `.env` sudah dibuat
- Cek apakah `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` sudah diisi
- Restart dev server setelah mengubah `.env`

### Error: "relation does not exist"
- Pastikan SQL schema sudah dijalankan di Supabase
- Cek di Table Editor apakah semua tabel sudah terbuat

### Tiket tidak berkurang saat order
- Cek apakah PostgreSQL function `decrease_ticket_stock` sudah dibuat
- Cek di SQL Editor apakah ada error

---

## cara push
```sh
git init
```
```sh
git add .
```
```sh
git commit -m "nambahin sesatu texks random"
```
```sh
git push
```
**Dibuat dengan ❤️ menggunakan Vue + Supabase**