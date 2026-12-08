import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/features/auth/contexts/authContext';
import { AuthModalProvider } from '@/features/auth/contexts/authModal.context';
import { AuthModal } from '@/features/auth/components/AuthModal';
import { GoogleOneTap } from '@/features/auth/components/GoogleOneTap';
import { QueryProvider } from '@/providers/QueryProvider';

export const metadata: Metadata = {
  title: 'MODORA — Minimalist European Luxury & Artisanal Wardrobe',
  description:
    'Qualitative tailoring and artisanal wardrobe foundations. Fluid monochromes, tailored coats, and curated archives.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">
        <QueryProvider>
          <AuthProvider>
            <AuthModalProvider>
              {children}
              {/* AuthModal rendered at root so it works on every page */}
              <AuthModal />
              {/* Google One Tap prompt for visitors */}
              <Suspense fallback={null}>
                <GoogleOneTap />
              </Suspense>
            </AuthModalProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
