import WaitlistForm from '@/components/WaitlistForm';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Join the Waitlist — Tournacent',
  description: 'Get early access to Tournacent. Financial challenges with friends — real stakes, real accountability.',
};

export default function WaitlistPage() {
  return (
    <div className="flex items-center justify-center px-5 sm:px-6 py-20">
      <div className="max-w-lg w-full text-center">
        <img src="/icons/ticket-lg.svg" alt="" width={128} height={128} className="mx-auto" />
        <h1 className="mt-4 text-4xl font-display font-extrabold text-text">Save your spot</h1>
        <p className="mt-3 mb-8 text-lg text-subtext leading-relaxed">
          Be the first to know when Tournacent launches: money challenges with friends, where the top
          qualifying score wins the prize pool.
        </p>
        <WaitlistForm />
        <p className="mt-3 text-sm text-subtext">We&apos;ll only email you when we launch.</p>
      </div>
    </div>
  );
}
