import Hero from '@/components/Hero';
import HowItWorks from '@/components/HowItWorks';
import ChallengeGrid from '@/components/ChallengeGrid';
import Rules from '@/components/Rules';
import Pricing from '@/components/Pricing';
import FAQ from '@/components/FAQ';
import WaitlistForm from '@/components/WaitlistForm';

export default function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <ChallengeGrid />
      <Rules />
      <Pricing />
      <FAQ />

      <section id="waitlist" className="px-5 sm:px-6 pb-20 sm:pb-24">
        <div className="max-w-3xl mx-auto bg-soft rounded-lg border border-border px-6 py-10 sm:p-12 text-center">
          <img src="/icons/ticket-lg.svg" alt="" width={128} height={128} className="mx-auto" />
          <h2 className="mt-4 text-3xl sm:text-4xl font-display font-extrabold text-text">
            Save your spot
          </h2>
          <p className="mt-3 mb-8 text-lg text-subtext">
            Join the waitlist and be the first to know when we launch.
          </p>
          <div className="max-w-lg mx-auto">
            <WaitlistForm />
          </div>
        </div>
      </section>
    </>
  );
}
