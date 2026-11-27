import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// base './' supaya sama-sama jalan di GitHub Pages dan dalam APK
export default defineConfig({ plugins: [react()], base: './' })
