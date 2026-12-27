import AppScreen from './AppScreen';

const STEPS = [
  {
    title: 'Pick a challenge',
    body: 'Choose one of six, from a 7-day rate check to a 30-day debt sprint. Go solo, or send friends a code and play as a group of 3 or more.',
    screen: 'browse',
    alt: 'The list of challenges in the app, each with its length and buy-in',
  },
  {
    title: 'Finish tasks, earn points',
    body: 'Pay down a card, cancel a subscription, take a quiz. Tasks are checked with bank data from Plaid, photos, quizzes, forms and counters.',
    screen: 'tasks',
    alt: 'The task list for Debt Destroyer Sprint, with points for each task',
  },
  {
    title: 'Win the pool',
    body: 'When time runs out, the top qualifying score wins. Winnings are paid through Stripe to your bank account.',
    screen: 'results',
    alt: 'The results screen, showing that Sam won a $125.00 prize pool',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 sm:py-24 px-5 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-text">How it works</h2>

        <ol className="mt-10 grid md:grid-cols-3 gap-5">
          {STEPS.map((step) => (
            <li
              key={step.screen}
              className="flex flex-col bg-surface rounded-lg border border-border overflow-hidden"
            >
              <div className="p-6 pb-8">
                <h3 className="text-xl font-display font-extrabold text-text">{step.title}</h3>
                <p className="mt-2 text-subtext leading-relaxed">{step.body}</p>
              </div>
              <div className="mt-auto h-96 overflow-hidden px-6">
                <AppScreen
                  name={step.screen}
                  alt={step.alt}
                  sizes="280px"
                  className="w-full max-w-[17.5rem] mx-auto"
                />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
