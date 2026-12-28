import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import Stripe from 'https://esm.sh/stripe@14?target=deno';
import { syncPayoutAccount } from '../_shared/payout-account.ts';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET')!, {
  apiVersion: '2024-06-20',
  httpClient: Stripe.createFetchHttpClient(),
});

// Each Stripe webhook endpoint signs with its own secret. Payments, and events
// about winners' connected accounts, come from separate endpoints.
const WEBHOOK_SECRETS = [
  'STRIPE_WEBHOOK_SECRET',
  'STRIPE_WEBHOOK_SECRET_CONNECT',
  'STRIPE_WEBHOOK_SECRET_THIN',
]
  .map((name) => Deno.env.get(name))
  .filter((secret): secret is string => !!secret);

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' },
    });
  }

  const body = await req.text();
  const signature = req.headers.get('stripe-signature');
  if (!signature) {
    return new Response('Missing stripe-signature', { status: 400 });
  }

  // Try each secret in turn: only the one for the sending endpoint verifies
  let event: Stripe.Event | null = null;
  for (const secret of WEBHOOK_SECRETS) {
    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, secret);
      break;
    } catch {
      // Signed with a different secret
    }
  }

  if (!event) {
    return new Response('Webhook signature verification failed', { status: 400 });
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const pi = event.data.object as Stripe.PaymentIntent;
        const { challenge_id, user_id } = pi.metadata;
        if (!challenge_id || !user_id) break;

        // Atomic + idempotent: marks paid, increments prize pool, and records
        // the transaction in a single DB transaction. Duplicate webhook
        // deliveries return false and have no effect (no double-count).
        const { data: recorded, error: rpcError } = await supabase.rpc('record_buyin_payment', {
          p_challenge_id: challenge_id,
          p_user_id: user_id,
        });
        if (rpcError) throw new Error(rpcError.message);

        // Reopening the payment sheet creates a new PaymentIntent and stores
        // its id. Keep the one that was actually paid, so a refund can find it.
        if (recorded) {
          const { error: piError } = await supabase
            .from('challenge_participants')
            .update({ stripe_payment_intent_id: pi.id })
            .eq('challenge_id', challenge_id)
            .eq('user_id', user_id);
          if (piError) console.error('Could not store paid PaymentIntent:', piError.message);
        }

        break;
      }

      case 'payment_intent.payment_failed': {
        const pi = event.data.object as Stripe.PaymentIntent;
        const { challenge_id, user_id } = pi.metadata;
        if (!challenge_id || !user_id) break;

        await supabase.from('transactions').insert({
          user_id,
          challenge_id,
          amount: pi.amount / 100,
          transaction_type: 'buy_in',
          status: 'denied',
          denial_reason: pi.last_payment_error?.message ?? 'Payment failed',
        });

        break;
      }
    }

    // Payout account changed, in either Stripe event format. Thin events carry
    // only the account's id, so the account is always read fresh.
    if (/^(v1\.|v2\.core\.)?account(\[.*\])?\.updated$/.test(event.type)) {
      const accountId = (event.data as any)?.object?.id ?? (event as any).related_object?.id;
      if (accountId) await syncPayoutAccount(stripe, supabase, accountId);
    }

    return new Response(JSON.stringify({ received: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: any) {
    console.error('stripe-webhook handler error:', error.message);
    // Return 500 so Stripe retries (exponential backoff). The handlers are
    // idempotent, so a retry of an already-processed event is a safe no-op,
    // while a transient DB failure no longer silently drops a paid buy-in.
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
