import Glyph from './Glyph';

const RULES = [
  {
    icon: 'tasks-sm',
    title: 'Finish every mandatory task to qualify',
    body: "They're marked in each challenge. Miss one and you're disqualified, whatever your score.",
  },
  {
    icon: 'trophy-sm',
    title: 'The top qualifying score wins the pool',
    body: 'If players tie for first, they split it evenly.',
  },
  {
    icon: 'wallet-sm',
    title: 'Drop out and your buy-in stays in the pool',
    body: 'Someone else will be playing for it.',
  },
  {
    icon: 'cash-sm',
    title: 'If nobody qualifies, everyone is refunded',
    body: 'Every buy-in goes back in full to the card it came from, even if you dropped out.',
  },
  {
    icon: 'hourglass-sm',
    title: 'Too few buy-ins cancels the challenge',
    body: 'If fewer than 3 players pay within 48 hours of the start, anyone who paid is refunded.',
  },
];

const STANDINGS = [
  { name: 'Sam', points: 350 },
  { name: 'Avery', points: 295 },
  { name: 'Morgan', points: 265 },
];

export default function Rules() {
  return (
    <section id="rules" className="py-20 sm:py-24 px-5 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-text">
          Who gets the money
        </h2>

        <div className="mt-10 grid lg:grid-cols-[1fr_1.35fr] gap-8 lg:gap-14 items-start">
          <div className="bg-surface rounded-lg border border-border p-6">
            <div className="text-center">
              <img src="/icons/coin-stack-lg.svg" alt="" width={104} height={104} className="mx-auto" />
              <p className="mt-2 text-subtext">Prize pool</p>
              <p className="text-6xl font-display font-extrabold text-gold-ink">$125</p>
              <p className="mt-1 text-subtext">Example: 5 players, $25 each</p>
            </div>
            <ol className="mt-6 pt-4 border-t border-border space-y-1">
              {STANDINGS.map((player, i) => (
                <li
                  key={player.name}
                  className={`flex items-center gap-3 rounded-sm px-3 py-2.5 font-semibold text-text ${i === 0 ? 'bg-soft' : ''}`}
                >
                  <img src={`/icons/rank-${i + 1}-md.svg`} alt={`Rank ${i + 1}`} width={32} height={32} />
                  <span className="flex-1">{player.name}</span>
                  <span>{player.points} pts</span>
                </li>
              ))}
            </ol>
          </div>

          <ul className="divide-y divide-border">
            {RULES.map((rule) => (
              <li key={rule.title} className="flex gap-4 py-5 first:pt-0 last:pb-0">
                <span className="text-primary pt-0.5">
                  <Glyph name={rule.icon} size={26} />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-text">{rule.title}</h3>
                  <p className="mt-1 text-subtext leading-relaxed">{rule.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
