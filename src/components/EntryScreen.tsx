import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import {
  EMPTY_DIGITS,
  parsePastedRoll,
  validateRollDigits,
  type RollDigits,
} from '../lib/rollNumber';

interface EntryScreenProps {
  onContinue: (rollNumber: string) => Promise<void>;
  isChecking: boolean;
  serverError: string | null;
  onClearServerError: () => void;
}

const SLOT_LABELS = ['Y1', 'Y2', 'S', 'P1', 'P2', 'N1', 'N2'] as const;

export function EntryScreen({
  onContinue,
  isChecking,
  serverError,
  onClearServerError,
}: EntryScreenProps) {
  const [digits, setDigits] = useState<RollDigits>([...EMPTY_DIGITS] as RollDigits);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const validation = validateRollDigits(digits);

  useEffect(() => {
    // Focus first empty slot subtly on mount on non-touch desktop screens
    const isDesktop = window.matchMedia('(pointer: fine)').matches;
    if (isDesktop) {
      inputRefs.current[0]?.focus();
    }
  }, []);

  const focusSlot = (index: number) => {
    const clamped = Math.max(0, Math.min(6, index));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const handleChange = (index: number, rawValue: string) => {
    onClearServerError();

    // Handle mobile autofill / multi-char paste falling into onChange
    if (rawValue.length > 1) {
      const parsed = parsePastedRoll(rawValue);
      if (parsed) {
        setDigits(parsed);
        const firstEmpty = parsed.findIndex((d) => d === '');
        focusSlot(firstEmpty === -1 ? 6 : firstEmpty);
      }
      return;
    }

    const upper = rawValue.toUpperCase();
    // Restrict editable positions strictly to numeric digits 0-9
    if (upper !== '' && !/^[0-9]$/.test(upper)) {
      return;
    }

    const next = [...digits] as RollDigits;
    next[index] = upper;
    setDigits(next);

    if (upper !== '' && index < 6) {
      focusSlot(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index] === '' && index > 0) {
        e.preventDefault();
        const next = [...digits] as RollDigits;
        next[index - 1] = '';
        setDigits(next);
        focusSlot(index - 1);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      focusSlot(index - 1);
    } else if (e.key === 'ArrowRight' && index < 6) {
      e.preventDefault();
      focusSlot(index + 1);
    } else if (e.key === 'Enter' && validation.isValid && !isChecking) {
      e.preventDefault();
      void onContinue(validation.rollNumber);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    onClearServerError();
    const pasted = e.clipboardData.getData('text');
    const parsed = parsePastedRoll(pasted);
    if (parsed) {
      setDigits(parsed);
      const firstEmpty = parsed.findIndex((d) => d === '');
      focusSlot(firstEmpty === -1 ? 6 : firstEmpty);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.isValid || isChecking) return;
    void onContinue(validation.rollNumber);
  };

  const renderSlot = (slotIndex: number) => {
    const isInvalid = validation.invalidSlots[slotIndex];
    const hasValue = digits[slotIndex] !== '';

    return (
      <div key={slotIndex} className="flex flex-col items-center">
        <input
          ref={(el) => {
            inputRefs.current[slotIndex] = el;
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={10}
          value={digits[slotIndex]}
          onChange={(e) => handleChange(slotIndex, e.target.value)}
          onKeyDown={(e) => handleKeyDown(slotIndex, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          aria-label={`Roll number digit ${SLOT_LABELS[slotIndex]}`}
          aria-invalid={isInvalid}
          autoComplete="off"
          spellCheck={false}
          className={[
            'w-9 h-12 sm:w-12 sm:h-14 md:w-14 md:h-16 text-center font-mono font-bold text-lg sm:text-2xl md:text-[26px]',
            'bg-[#0F1118] border-[1.5px] rounded-[2px] outline-none transition-all duration-150',
            'caret-amber-400',
            isInvalid
              ? 'border-red-500 text-red-400 bg-red-950/25 shadow-[0_0_16px_rgba(239,68,68,0.45)] focus:border-red-400'
              : hasValue
                ? 'border-white/70 text-[#F4F3EE] focus:border-amber-400 focus:shadow-[0_0_18px_rgba(245,158,11,0.3)]'
                : 'border-white/20 text-[#F4F3EE] hover:border-white/40 focus:border-amber-400 focus:shadow-[0_0_18px_rgba(245,158,11,0.28)]',
          ].join(' ')}
        />
        <span
          className={[
            'mt-1.5 text-[10px] sm:text-[11px] font-condensed uppercase tracking-[0.06em] min-h-[14px] leading-none transition-opacity duration-150',
            isInvalid
              ? 'text-red-400 underline underline-offset-2 decoration-red-500 opacity-100 font-semibold'
              : 'opacity-0 select-none',
          ].join(' ')}
          aria-live="polite"
        >
          invalid
        </span>
      </div>
    );
  };

  const renderFixed = (text: string) => (
    <div className="flex flex-col items-center">
      <div
        aria-hidden="true"
        className="h-12 sm:h-14 md:h-16 px-2.5 sm:px-3.5 flex items-center justify-center bg-white/[0.06] border-[1.5px] border-white/15 rounded-[2px] font-mono font-bold text-base sm:text-xl md:text-2xl tracking-[0.08em] text-amber-300/90 select-none"
      >
        {text}
      </div>
      <span className="mt-1.5 min-h-[14px] opacity-0 select-none text-[10px]" aria-hidden="true">
        -
      </span>
    </div>
  );

  return (
    <main className="relative flex-1 flex flex-col items-center justify-center px-4 py-12 sm:py-16">
      <div className="w-full max-w-3xl mx-auto text-center">
        {/* Top line */}
        <p className="animate-reveal font-condensed uppercase tracking-[0.3em] text-sm sm:text-base md:text-lg text-amber-300/90 font-semibold mb-3">
          Hi mawa
        </p>

        {/* Hero Title */}
        <div className="animate-reveal-delay-1 relative inline-block mb-4">
          <h1 className="font-display uppercase text-[clamp(3.25rem,12vw,7.25rem)] leading-[0.9] tracking-[0.03em] text-[#F4F3EE] drop-shadow-[0_12px_36px_rgba(225,29,72,0.22)]">
            CINEMA POLL
          </h1>
          <div
            aria-hidden="true"
            className="mt-2.5 mx-auto h-[3px] w-28 sm:w-40 bg-gradient-to-r from-[#DC2626] via-[#F59E0B] to-[#7C3AED]"
          />
        </div>

        {/* Prompt */}
        <p className="animate-reveal-delay-2 font-condensed uppercase tracking-[0.18em] text-xl sm:text-2xl md:text-3xl text-white/90 font-bold mt-6 mb-9 sm:mb-11">
          Roll number kottu
        </p>

        {/* Segmented Roll Number Form */}
        <form onSubmit={handleSubmit} className="animate-reveal-delay-3 flex flex-col items-center">
          <div
            role="group"
            aria-label="Segmented Roll Number Input"
            className="inline-flex items-start justify-center gap-1 sm:gap-1.5 md:gap-2 p-3 sm:p-5 bg-[#0C0E14]/90 border border-white/12 panel-texture max-w-full"
          >
            {/* Year: 24 | 25 | 26 */}
            <div className="flex gap-1 sm:gap-1.5">
              {renderSlot(0)}
              {renderSlot(1)}
            </div>

            {/* Fixed VD */}
            {renderFixed('VD')}

            {/* Section: 1 | 5 */}
            {renderSlot(2)}

            {/* Fixed A */}
            {renderFixed('A')}

            {/* Suffix: Prefix (66|05|01|03|25|02) + 2 digits */}
            <div className="flex gap-1 sm:gap-1.5">
              {renderSlot(3)}
              {renderSlot(4)}
              {renderSlot(5)}
              {renderSlot(6)}
            </div>
          </div>

          {/* Inline validation hint */}
          <div className="min-h-[28px] mt-4 px-2 flex items-center justify-center">
            {serverError ? (
              <p role="alert" className="text-xs sm:text-sm text-red-400 font-medium">
                {serverError}
              </p>
            ) : validation.messages.length > 0 ? (
              <p role="alert" className="text-xs sm:text-sm text-red-400/95 font-medium">
                {validation.messages[0]}
              </p>
            ) : (
              <p className="text-[11px] sm:text-xs font-mono tracking-[0.04em] text-[#989CB0]">
                Format: <span className="text-white/75">24/25/26</span> VD{' '}
                <span className="text-white/75">1/5</span> A{' '}
                <span className="text-white/75">66/05/01/03/25/02</span>XX
              </p>
            )}
          </div>

          {/* CTA Button */}
          <button
            type="submit"
            disabled={!validation.isValid || isChecking}
            className={[
              'comic-cta mt-5 inline-flex items-center justify-center gap-3 px-9 sm:px-12 py-4',
              'font-display uppercase tracking-[0.12em] text-xl sm:text-2xl',
              'border-[1.5px] rounded-[2px]',
              validation.isValid && !isChecking
                ? 'bg-[#F4F3EE] text-[#08090D] border-[#F4F3EE] cursor-pointer hover:bg-amber-300 hover:border-amber-300'
                : 'bg-white/[0.06] text-white/30 border-white/15 cursor-not-allowed shadow-none',
            ].join(' ')}
          >
            {isChecking ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>CHECKING</span>
              </>
            ) : (
              <>
                <span>LET&apos;S GO</span>
                <ArrowRight className="w-5 h-5 stroke-[2.5]" />
              </>
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
