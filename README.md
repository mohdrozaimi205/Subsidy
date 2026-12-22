# SUBSIDI – Kalkulator Subsidi Bahan Api

Versi tanpa iklan bagi subsidy.base44.app — design & fungsi sama.

- **Web app:** https://mohdrozaimi205.github.io/Subsidy/
- **APK:** tab *Releases* (dibina automatik oleh GitHub Actions setiap kali kod dikemaskini)

## Ciri
- Harga pasaran dari data.gov.my, dikemaskini **setiap 6 jam tepat pada 12:00 pagi, 6:00 pagi, 12:00 tengah hari & 6:00 petang** (waktu Malaysia), tanpa henti
- Kalkulator BUDI Madani, BUDI Diesel, Cash Card SKDS 2.0, SKDS 1.0, e-Nelayan, Cash Card Full Amount
- APK: semakan harga di latar belakang setiap 6 jam walaupun app ditutup + notifikasi bila harga minyak berubah
- APK: butang "Check for update" + semakan automatik versi baharu dari GitHub Releases
- Butiran jumlah Cash Card ikut format resit asal EDC (AMOUNT PUMPED, SUBSIDY, AMOUNT PAID)
- Popup "Apa yang baharu" (web/public/whatsnew.json) untuk APK & web app
- Feedback: 5 bintang + cadangan, dihantar ke repo Subsidy-Feedback (GitHub Issues) melalui Cloudflare Worker (folder feedback-worker)
- Popup Harga Minyak Terkini (boleh edit), rekod sejarah harga, stesen minyak berdekatan (GPS), kongsi, mod gelap

## Struktur
- `web/` – kod web app (React + Vite + Tailwind)
- `app/` – projek Android Studio (WebView memuatkan `app/src/main/assets/web`)

Created By Abang Mie BHP 2026
