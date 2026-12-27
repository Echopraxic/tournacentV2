import { readFileSync } from 'fs';
import path from 'path';
import { marked } from 'marked';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy — Tournacent',
  description: 'How Tournacent collects, uses, and protects your personal information.',
};

export default function PrivacyPage() {
  const filePath = path.join(process.cwd(), 'content', 'privacy.md');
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
