# Daily Report v1.1.0 — By DPK.Tech

Panduan memasang Daily Report sebagai aplikasi sendiri, dengan login Google dan data online yang bisa dibuka dari HP mana saja.

## Yang dibutuhkan

- Akun Google (untuk Firebase, gratis).
- Laptop atau PC, dipakai sekali saat upload aplikasi.
- Opsional: akun Google Play Console (biaya sekali sekitar 25 USD) kalau ingin aplikasinya ada di Play Store. Tanpa ini, file APK tetap bisa dipasang langsung ke HP.

## Isi folder

| File | Fungsi |
|---|---|
| `public/index.html` | Aplikasi Daily Report |
| `public/firebase-config.js` | Kunci sambungan ke Firebase (wajib diisi) |
| `public/manifest.webmanifest`, `public/sw.js`, ikon | Supaya bisa dipasang sebagai aplikasi dan tetap jalan saat sinyal hilang |
| `firestore.rules` | Aturan keamanan: siapa boleh membaca dan menulis apa |
| `firebase.json` | Pengaturan upload ke Firebase Hosting |

## Langkah 1: Buat project Firebase

1. Buka https://console.firebase.google.com dan klik **Add project**. Beri nama, misalnya `daily-report-dpk`.
2. Menu **Build → Authentication → Get started → Sign-in method → Google → Enable**, pilih email support, lalu **Save**.
3. Menu **Build → Firestore Database → Create database**. Pilih lokasi **asia-southeast2 (Jakarta)**, lalu mode **production**.
4. Klik ikon gerigi **Project settings → General**. Di bagian *Your apps*, klik ikon **</>** (Web). Beri nama `Daily Report`, lalu **Register app**.
5. Salin isi `firebaseConfig` yang muncul ke file `public/firebase-config.js`, menggantikan semua tulisan `ISI_...`.

## Langkah 2: Upload aplikasi (di laptop/PC)

1. Pasang Node.js dari https://nodejs.org (versi LTS).
2. Buka Terminal atau Command Prompt di folder ini, lalu jalankan:

```
npm install -g firebase-tools
firebase login
firebase use --add
firebase deploy
```

Saat `firebase use --add`, pilih project yang dibuat di Langkah 1.

3. Setelah selesai, muncul alamat seperti `https://daily-report-dpk.web.app`. Itulah alamat aplikasi Anda.

## Langkah 3: Coba dan pindahkan data lama

1. Buka alamat aplikasi di Chrome HP, lalu ketuk **Masuk dengan Google**.
2. Buat outlet, misalnya **DPK Signature vol.3**. Akun Anda otomatis menjadi **Pemilik**.
3. Untuk memindahkan data dari versi Claude:
   - Di versi Claude, buka tab **Anggaran & Conclusion**, lalu ketuk **Export data (untuk aplikasi baru)** dan simpan file JSON-nya.
   - Di aplikasi baru, buka tab **Anggaran & Conclusion → Pengaturan outlet → Pindahkan data dari versi Claude**, lalu pilih file tadi.
4. Tambahkan karyawan: di **Pengaturan outlet → Karyawan**, ketik email Google tiap karyawan. Mereka cukup masuk dengan akun Google tersebut.

## Langkah 4: Buat APK

1. Buka https://www.pwabuilder.com dan masukkan alamat aplikasi Anda, lalu klik **Start**.
2. Klik **Package for stores → Android → Generate Package**. Isi *Package ID*, misalnya `tech.dpk.dailyreport`, lalu download file zip-nya.
3. Isi zip:
   - `*.apk`: untuk dipasang langsung ke HP.
   - `*.aab`: untuk upload ke Play Store.
   - `signing.keystore` dan `signing-key-info.txt`: **simpan baik-baik**. Tanpa file ini, aplikasi tidak bisa diperbarui di Play Store.
   - `assetlinks.json`: salin isinya ke `public/.well-known/assetlinks.json`, lalu jalankan `firebase deploy` lagi. Langkah ini menghilangkan bar alamat browser di dalam aplikasi.
4. Kirim file `.apk` ke HP, buka, lalu izinkan **Install dari sumber tidak dikenal**.

## Hak akses

| | Pemilik | Karyawan |
|---|---|---|
| Tab Harian: isi dan lihat laporan | Ya | Ya |
| Edit atau hapus laporan (dengan alasan + selfie) | Ya | Ya |
| Anggaran & Conclusion, download laporan | Ya | Tidak |
| Report edit (riwayat perubahan + selfie) | Ya | Tidak |
| Ubah judul, kelola karyawan, hapus outlet | Ya | Tidak |

Aturan ini juga dijaga di server lewat `firestore.rules`, jadi karyawan tidak bisa membaca data keuangan walaupun mencoba lewat cara lain.

## Catatan

- Aplikasi tetap bisa dipakai saat sinyal hilang. Data disimpan di HP dulu, lalu dikirim otomatis saat online.
- Firebase gratis untuk pemakaian kecil (paket Spark). Untuk beberapa outlet dengan laporan harian, biasanya tidak perlu bayar.
- Saat memperbarui aplikasi, ganti isi folder `public`, lalu jalankan `firebase deploy`. Nomor versi di `sw.js` (`daily-report-v1.1.0`) sebaiknya ikut dinaikkan supaya HP mengambil versi baru.
