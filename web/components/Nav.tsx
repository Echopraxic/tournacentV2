import Link from 'next/link';

const LINKS = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#challenges', label: 'Challenges' },
  { href: '/#rules', label: 'Rules' },
];

export default function Nav() {
  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-surface px-5 sm:px-6">
      <div className="max-w-6xl mx-auto h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-display font-extrabold text-text">
          <img src="/icons/splash-icon.svg" alt="" width={36} height={36} />
          Tournacent
        </Link>
        <div className="flex items-center gap-7">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="hidden md:block text-sm font-medium text-subtext hover:text-text transition-colors"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/#waitlist"
            className="px-4 py-2.5 rounded-md text-sm font-semibold bg-primary text-on-primary hover:bg-primary-muted transition-colors whitespace-nowrap"
          >
            Join waitlist
          </Link>
        </div>
      </div>
    </nav>
  );
}
