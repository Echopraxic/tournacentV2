import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

// Stripe only accepts web addresses for its onboarding return links, so it sends
// people here and this forwards them to the app. The destination is fixed.
serve(() =>
  new Response('You can close this page and go back to the Tournacent app.', {
    status: 302,
    headers: { Location: 'tournacent://wallet', 'Cache-Control': 'no-store' },
  })
);
