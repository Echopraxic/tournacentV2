import AppScreen from './AppScreen';
import WaitlistForm from './WaitlistForm';

export default function Hero() {
  return (
    <section className="px-5 sm:px-6 pt-12 lg:pt-0 overflow-hidden border-b border-border">
      <div className="max-w-6xl mx-auto grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[1.1fr_1fr] gap-12 lg:gap-16 lg:h-[42rem]">
        <div className="self-center">
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-display font-extrabold text-text leading-[1.05] text-balance">
            Win at your finances.
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-subtext leading-relaxed max-w-lg">
            Take on a money challenge with friends. Everyone buys in, every task is verified, and the
            top qualifying score takes the prize pool.
          </p>
          <div className="mt-8 max-w-lg">
            <WaitlistForm />
            <p className="mt-3 text-sm text-subtext">
              Coming to iOS and Android. We&apos;ll only email you when we launch.
            </p>
          </div>
        </div>

        <div className="h-[30rem] lg:h-auto lg:pt-14">
          <AppScreen
            name="leaderboard"
            alt="The app's leaderboard, with Sam in 2nd place, 35 points behind Avery"
            sizes="(min-width: 1024px) 380px, 320px"
            eager
            className="w-80 max-w-full lg:w-[23.75rem] mx-auto lg:ml-auto lg:mr-6"
          />
        </div>
      </div>
    </section>
  );
}
