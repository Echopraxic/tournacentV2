import { readFileSync } from 'fs';
import path from 'path';
import { marked } from 'marked';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Service — Tournacent',
  description: 'Tournacent Terms of Service — rules for challenges, payments, and account use.',
};

export default function TermsPage() {
  const filePath = path.join(process.cwd(), 'content', 'terms.md');
  const raw = readFileSync(filePath, 'utf8');
  const html = marked(raw) as string;

  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-6 py-14">
      <article
        className="prose max-w-none"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
