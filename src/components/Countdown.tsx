import { useEffect, useState } from 'react';

const TARGET_TIMESTAMP_MS = new Date('2027-01-27T00:00:00+05:30').getTime();

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isComplete: boolean;
}

function getTimeLeft(): TimeLeft {
  const diff = TARGET_TIMESTAMP_MS - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isComplete: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isComplete: false };
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function Countdown() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => getTimeLeft());

  useEffect(() => {
    const id = window.setInterval(() => {
      setTimeLeft(getTimeLeft());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const units = [
    { label: 'DAYS', value: String(timeLeft.days).padStart(2, '0') },
    { label: 'HOURS', value: pad2(timeLeft.hours) },
    { label: 'MINUTES', value: pad2(timeLeft.minutes) },
    { label: 'SECONDS', value: pad2(timeLeft.seconds) },
  ];

  return (
    <section
      aria-label="Countdown to screening"
      className="relative w-full max-w-4xl mx-auto px-4 pt-12 pb-16 sm:pt-16 sm:pb-20"
    >
      <div className="border-t border-white/10 pt-10 sm:pt-12 text-center">
        <p className="font-condensed uppercase tracking-[0.28em] text-xs sm:text-sm text-[#989CB0] mb-2">
          {timeLeft.isComplete ? 'SHOWTIME' : 'FEST IN'}
        </p>
        <p className="font-condensed uppercase tracking-[0.14em] text-xs text-white/45 mb-7">
          27 JANUARY 2027
        </p>

        {timeLeft.isComplete ? (
          <div className="inline-block border border-amber-400/50 bg-[#0E1017] px-8 py-5">
            <p className="font-display tracking-[0.06em] text-3xl sm:text-4xl text-amber-300">
              CURTAINS UP.
            </p>
            <p className="text-sm text-[#989CB0] mt-2">
              The countdown has ended. The screening window is live.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:gap-4 max-w-2xl mx-auto">
            {units.map((unit) => (
              <div
                key={unit.label}
                className="relative bg-[#0E1017]/95 border border-white/12 px-2 py-4 sm:px-5 sm:py-6 panel-texture overflow-hidden"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white/35 to-transparent"
                />
                <div className="font-display tabular-nums text-3xl sm:text-5xl md:text-6xl leading-none tracking-[0.02em] text-[#F4F3EE]">
                  {unit.value}
                </div>
                <div className="font-condensed uppercase tracking-[0.2em] text-[10px] sm:text-xs text-[#989CB0] mt-2.5">
                  {unit.label}
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="mt-9 font-condensed uppercase tracking-[0.22em] text-xs sm:text-sm text-white/55 font-semibold">
          ORGANIZED BY <span className="text-emerald-satin font-bold">CSE(AI&amp;ML)</span> BRANCH
        </p>
      </div>
    </section>
  );
}
