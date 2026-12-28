/**
 * Reads a connected account from Stripe and, once it can receive money, marks
 * onboarding complete and sends any winnings that were waiting on it.
 * Safe to call repeatedly: payout-winner only sends payouts still pending.
 */
export async function syncPayoutAccount(stripe: any, supabase: any, accountId: string): Promise<boolean> {
  const account = await stripe.accounts.retrieve(accountId);

  // Accounts only request the transfers capability. charges_enabled is about
  // taking card payments, so it says nothing about receiving winnings.
  if (account.capabilities?.transfers !== 'active' || !account.payouts_enabled) return false;

  const { data: profile, error } = await supabase
    .from('profiles')
    .update({ stripe_onboarding_complete: true })
    .eq('stripe_account_id', account.id)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!profile) return true;

  const { data: pending, error: pendingError } = await supabase
    .from('transactions')
    .select('challenge_id')
    .eq('user_id', profile.id)
    .eq('transaction_type', 'payout')
    .eq('status', 'pending')
    .is('stripe_transfer_id', null);
  if (pendingError) throw new Error(pendingError.message);

  const challengeIds = [...new Set((pending ?? []).map((p: any) => p.challenge_id))];
  await Promise.allSettled(
    challengeIds.map((id) =>
      fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/payout-winner`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        },
        body: JSON.stringify({ challenge_id: id }),
      })
    )
  );
  return true;
}
