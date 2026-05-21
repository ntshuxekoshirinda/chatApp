// app/layout.tsx
import "@/app/globals.css"; // <--- MAKE SURE THIS IS EXACTLY THE FIRST LINE

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}