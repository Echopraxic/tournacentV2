import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  title: "You're invited — Tournacent",
  description: 'Join a money challenge with friends on Tournacent.',
  robots: { index: false },
};

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[A-Za-z0-9-]{4,16}$/.test(code)) notFound();
  const inviteCode = code.toUpperCase();

  return (
    <div className="flex items-center justify-center px-5 sm:px-6 py-16">
      <div className="max-w-lg w-full text-center">
        <img src="/icons/ticket-lg.svg" alt="" width={128} height={128} className="mx-auto" />
        <h1 className="mt-4 text-4xl font-display font-extrabold text-text">You&apos;re invited</h1>
        <p className="mt-3 text-lg text-subtext leading-relaxed">
          A friend wants you in their money challenge. Open the app to see it and join.
        </p>
        <p className="mt-8 py-5 rounded-md bg-surface border-2 border-primary text-4xl font-bold tracking-widest text-text">
          {inviteCode}
        </p>
        <a
          href={`tournacent://join/${inviteCode}`}
          className="mt-4 block px-6 py-3.5 rounded-md bg-primary text-on-primary font-semibold hover:bg-primary-muted transition-colors"
        >
          Open in Tournacent
        </a>
        <p className="mt-4 text-subtext leading-relaxed">
          Nothing happened? In the app, go to Browse, tap Enter Code and type the code above.
        </p>
        <p className="mt-8 pt-6 border-t border-border text-subtext">
          Don&apos;t have the app yet?{' '}
          <Link href="/waitlist" className="font-semibold text-primary underline underline-offset-4">
            Join the waitlist
          </Link>
        </p>
      </div>
    </div>
  );
}
