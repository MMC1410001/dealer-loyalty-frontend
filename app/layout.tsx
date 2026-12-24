import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/contexts/ThemeContext';

export const metadata: Metadata = {
  title: 'Acme Paints Chatbot',
  description: 'AI-powered assistant for Acme Paints',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="font-sans antialiased selection:bg-purple-500/30">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
