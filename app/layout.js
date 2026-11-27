import "./globals.css";

export const metadata = {
  title: "Patungin: Hitung Patungan Tanpa Ribet",
  description:
    "Patungin membantu menghitung patungan makan bareng secara adil, lengkap dengan pajak, service, diskon, dan ongkir.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#e83e8c",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
