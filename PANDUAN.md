# Panduan pemasangan: Sistem Aduan Kerosakan (Google Sheets + email)

Masa: lebih kurang 10 minit. Guna akaun Google yang akan "memiliki" sistem ini.

## 1. Cipta projek Apps Script
1. Buka https://script.google.com dan log masuk dengan akaun Google sistem.
2. Klik **Projek baharu** (New project). Namakan: `Sistem Aduan Kerosakan`.

## 2. Masukkan kod
1. Dalam fail `Code.gs`, padam semua kod asal, kemudian tampal isi fail **Code.gs** yang diberi.
2. Klik ikon **+** di sebelah "Files", pilih **HTML**, namakan `Index` (tanpa .html). Padam isi asal dan tampal isi fail **Index.html**.
3. Di bahagian atas `Code.gs`, ubah `TETAPAN`:
   - `emailPIC` untuk ICT dan Teknikal (boleh lebih dari satu, contoh `['a@x.com','b@x.com']`)
   - `pin` staf ICT dan Teknikal (jangan guna 1111 / 2222)
4. Klik **Simpan** (ikon cakera).

## 3. Jalankan setup sekali
1. Pilih fungsi `setup` di menu atas, klik **Run**.
2. Google akan minta kebenaran (Sheets dan hantar email). Klik **Review permissions**, pilih akaun, **Advanced → Go to Sistem Aduan Kerosakan (unsafe) → Allow**. Amaran ini biasa untuk skrip sendiri.
3. Dua Google Sheet baharu akan dicipta dalam Drive anda: **Aduan ICT** dan **Aduan Teknikal**. Data kedua-dua unit kekal berasingan.

## 4. Terbitkan sebagai laman web
1. Klik **Deploy → New deployment**, jenis **Web app**.
2. Execute as: **Me**. Who has access: **Anyone** (atau **Anyone within [organisasi]** jika akaun organisasi).
3. Klik **Deploy**, salin **Web app URL**. Itulah pautan sistem aduan untuk dikongsi kepada pengadu.

## Kegunaan harian
- Pengadu: buka pautan, isi borang, dapat nombor tiket (ICT-0001 / TEK-0001).
- PIC: terima email untuk setiap aduan baharu (subjek ada "SEGERA" jika keutamaan Tinggi), dengan pautan ke papan pemuka.
- Staf: tab **Staf ICT** / **Staf Teknikal**, masukkan PIN, kemas kini status dan catatan.
- Data juga boleh dilihat terus dalam Google Sheet masing-masing.

## Nota
- Akaun Gmail biasa boleh hantar ~100 email sehari; akaun Google Workspace ~1,500.
- Jika ubah kod selepas deploy: **Deploy → Manage deployments → Edit → Version: New version → Deploy** supaya pautan sama dikemas kini.
- Untuk tukar senarai jenis kerosakan, ubah `sub` dalam `TETAPAN` **dan** senarai yang sama dalam `Index.html` (bahagian `const CAT`).
