const FAQS = [
  {
    q: 'What is Tournacent?',
    a: "Tournacent is a gamified financial accountability app. You join challenges, complete real financial tasks verified by bank data and photos, and compete for a prize pool funded by buy-ins. The highest scorer who finishes every mandatory task wins the pool.",
  },
  {
    q: 'How do buy-ins work?',
    a: "When you join a group challenge, you pay a buy-in (typically $5–$25) via credit or debit card. All participants' buy-ins pool together. The top qualifying score at the end of the challenge wins the entire pool, minus Stripe processing fees.",
  },
  {
    q: 'How is task completion verified?',
    a: "Each task uses one of seven methods: Plaid bank data (savings deposits, debt payments, no-spend streaks), photo uploads (subscriptions canceled, negotiations documented), quizzes, form submissions, habit counters, text entries, or self-report. Verification is automated — no human review delays.",
  },
  {
    q: 'What if I drop out of a challenge?',
    a: "If you drop out, your buy-in is forfeited and added to the prize pool for remaining participants. You'll be marked as dropped out on the leaderboard and can no longer submit tasks. You only get the buy-in back if nobody qualifies to win or the challenge is cancelled.",
  },
  {
    q: "What if I don't finish a mandatory task?",
    a: "You're disqualified when the challenge ends and can't win the pool, whatever your score. Mandatory tasks are marked in the app, so you can see them before you join.",
  },
  {
    q: 'What if nobody qualifies?',
    a: "Every buy-in is refunded in full to the card it was paid with, including buy-ins from players who dropped out or were disqualified. Tournacent keeps none of it.",
  },
  {
    q: 'When do I receive my payout?',
    a: "Payouts are initiated within 24 hours of a challenge ending via Stripe Connect. You need to connect a bank account to receive winnings. If you win without a connected account, you'll be prompted to set one up — your funds are held safely until you do.",
  },
  {
    q: 'Is my bank data safe?',
    a: "Bank connections are powered by Plaid, trusted by tens of millions of users. We receive read-only access to transaction data — we cannot move money from your account. All data is encrypted in transit (TLS 1.2+) and at rest.",
  },
  {
    q: 'What devices is Tournacent available on?',
    a: "iOS and Android. The app launches soon — join the waitlist to get notified.",
  },
  {
    q: 'What is the age requirement?',
    a: "You must be at least 13 years old to use Tournacent, in compliance with COPPA. Age is verified at signup.",
  },
];

export default function FAQ() {
  return (
    <section className="py-20 sm:py-24 px-5 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-text">
          Questions and answers
        </h2>

        <div className="mt-8 space-y-3">
          {FAQS.map((item) => (
            <details key={item.q} className="group bg-surface rounded-md border border-border">
              <summary className="flex items-center justify-between gap-4 px-5 py-4 font-semibold text-text cursor-pointer rounded-md">
                {item.q}
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  className="w-5 h-5 shrink-0 text-subtext transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <p className="px-5 pb-5 text-subtext leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
