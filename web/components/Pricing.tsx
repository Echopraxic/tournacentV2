export default function Pricing() {
  return (
    <section className="py-20 sm:py-24 px-5 sm:px-6 bg-surface border-y border-border">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-text">
          We don&apos;t take a cut
        </h2>

        <dl className="mt-10 grid sm:grid-cols-2 gap-8 sm:gap-0 sm:divide-x divide-border">
          <div className="sm:pr-10">
            <dt className="font-semibold text-text">Tournacent&apos;s share of the pool</dt>
            <dd className="mt-1 text-6xl font-display font-extrabold text-primary">0%</dd>
            <dd className="mt-3 text-subtext leading-relaxed">
              The prize pool goes to the winner, not to us.
            </dd>
          </div>
          <div className="sm:pl-10">
            <dt className="font-semibold text-text">Stripe&apos;s processing fee</dt>
            <dd className="mt-1 text-4xl sm:text-5xl sm:leading-[3.75rem] font-display font-extrabold text-text">
              ~2.9% + $0.30
            </dd>
            <dd className="mt-3 text-subtext leading-relaxed">
              Standard card fee on each buy-in. It goes to Stripe.
            </dd>
          </div>
        </dl>

        <p className="mt-12 text-sm text-subtext leading-relaxed max-w-3xl">
          Tournacent is not a bank, financial advisor, or money transmitter. All payments are
          processed by Stripe, Inc., a licensed payment service provider. Prize pool funds are held by
          Stripe. Past challenge performance does not guarantee future results.
        </p>
      </div>
    </section>
  );
}
