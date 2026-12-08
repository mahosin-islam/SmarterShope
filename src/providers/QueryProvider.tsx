'use client';

import React, { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Keep cached data fresh for 2 minutes so switching between admin pages is instant
            staleTime: 2 * 60 * 1000,
            // Retain unused cache in memory for 15 minutes
            gcTime: 15 * 60 * 1000,
            // Avoid jarring re-fetches on every window tab focus
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
