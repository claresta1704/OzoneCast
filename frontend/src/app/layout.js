import "./globals.css";

export const metadata = {
  title: "OzoneCast",
  description: "Ozone concentration prediction for Jabodetabek",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}