import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface px-5 sm:px-6">
      <div className="max-w-6xl mx-auto py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-subtext">
        <p>© 2026 Tournacent. All rights reserved.</p>
        <div className="flex items-center gap-6">
          <Link href="/privacy" className="hover:text-text transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-text transition-colors">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}
