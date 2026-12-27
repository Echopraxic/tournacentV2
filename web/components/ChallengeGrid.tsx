import { CHALLENGES } from '@/lib/presets';
import Glyph from './Glyph';

export default function ChallengeGrid() {
  return (
    <section id="challenges" className="py-20 sm:py-24 px-5 sm:px-6 bg-surface border-y border-border">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-text">
          Six challenges, zero excuses
        </h2>
        <p className="mt-3 text-lg text-subtext max-w-xl">
          Each one is a set of real money tasks with a deadline. Buy-ins only apply to group play.
        </p>

        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHALLENGES.map((challenge) => (
            <article
              key={challenge.id}
              className="flex flex-col bg-bg rounded-md border border-border p-5"
            >
              <div className="flex items-center gap-4">
                <img src={`/icons/badge-${challenge.id}.svg`} alt="" width={64} height={64} />
                <h3 className="text-lg font-display font-extrabold text-text leading-snug">
                  {challenge.name}
                </h3>
              </div>
              <p className="mt-4 text-subtext leading-relaxed">{challenge.tagline}</p>
              <ul className="mt-4 mb-5 flex flex-wrap gap-2">
                {challenge.highlights.map((highlight) => (
                  <li key={highlight} className="px-2.5 py-1 rounded-sm bg-soft text-sm text-text">
                    {highlight}
                  </li>
                ))}
              </ul>
              <ul className="mt-auto pt-4 border-t border-border flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-text">
                <li className="flex items-center gap-1.5">
                  <Glyph name="clock-sm" /> {challenge.duration_days} days
                </li>
                <li className="flex items-center gap-1.5">
                  <Glyph name="cash-sm" /> ${challenge.buy_in_amount} buy-in
                </li>
                <li className="flex items-center gap-1.5">
                  <Glyph name="tasks-sm" /> {challenge.task_count} tasks
                </li>
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
