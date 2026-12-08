import './index.css';
import type { ParentProps } from 'solid-js';
import { HydrationScript } from '@solidjs/web';

export function Document(props: ParentProps) {
  return (
    <html lang="id" data-component="Document">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Klinik Aisiyah Moyudan - Sistem Informasi Klinik</title>
        <meta
          name="description"
          content="Sistem Informasi Manajemen Klinik Pratama Aisiyah Moyudan dengan Rekam Medis Elektronik, Triage, Farmasi, Kasir, dan Bridging BPJS."
        />
        <meta property="og:title" content="Klinik Aisiyah Moyudan - Sistem Informasi Klinik" />
        <meta
          property="og:description"
          content="Sistem Informasi Manajemen Klinik Pratama Aisiyah Moyudan dengan Rekam Medis Elektronik, Triage, Farmasi, Kasir, dan Bridging BPJS."
        />
        <meta name="theme-color" content="#059669" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Klinik AM" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <HydrationScript />
      </head>
      <body>{props.children}</body>
    </html>
  );
}

export default Document;
