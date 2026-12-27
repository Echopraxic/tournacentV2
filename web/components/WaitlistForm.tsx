'use client';

import { useId, useState } from 'react';
import { getSupabase } from '@/lib/supabase';

type Status = 'idle' | 'loading' | 'success' | 'duplicate' | 'error';

export default function WaitlistForm() {
  const inputId = useId();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || status === 'loading') return;
    setStatus('loading');

    const { error } = await getSupabase().from('waitlist_emails').insert({ email });

    if (!error) {
      setStatus('success');
    } else if (error.code === '23505') {
      setStatus('duplicate');
    } else {
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <div role="status">
        <p className="text-2xl font-display font-extrabold text-primary">You&apos;re on the list</p>
        <p className="mt-1 text-subtext">We&apos;ll email you when Tournacent launches.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor={inputId} className="sr-only">
        Email address
      </label>
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          id={inputId}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@email.com"
          className="flex-1 min-w-0 px-4 py-3.5 rounded-md bg-surface border border-border-strong text-base text-text placeholder:text-subtext"
        />
        <button
          type="submit"
          disabled={status === 'loading'}
          className="px-6 py-3.5 rounded-md bg-primary text-on-primary font-semibold text-base hover:bg-primary-muted transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          {status === 'loading' ? 'Joining...' : 'Join waitlist'}
        </button>
      </div>
      <div role="status">
        {status === 'duplicate' && (
          <p className="mt-3 text-sm text-text">You&apos;re already on the list.</p>
        )}
        {status === 'error' && (
          <p className="mt-3 text-sm text-danger">That didn&apos;t go through. Please try again.</p>
        )}
      </div>
    </form>
  );
}
