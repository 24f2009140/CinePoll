export const ALLOWED_YEARS = ['24', '25', '26'] as const;
export const ALLOWED_SECTIONS = ['1', '5'] as const;
export const ALLOWED_SUFFIX_PREFIXES = ['66', '05', '01', '03', '25', '02'] as const;

export const ROLL_NUMBER_REGEX = /^(24|25|26)VD(1|5)A(66|05|01|03|25|02)(0[1-9]|[1-6][0-9]|7[01])$/;

/**
 * Editable digit indices (7 editable boxes total):
 * 0, 1  -> YY (24, 25, 26)
 * [fixed: VD]
 * 2     -> S  (1, 5)
 * [fixed: A]
 * 3, 4  -> Prefix (66, 05, 01, 03, 25, 02)
 * 5, 6  -> Tail digits (0-9, 0-9)
 */
export type RollDigits = [string, string, string, string, string, string, string];

export const EMPTY_DIGITS: RollDigits = ['', '', '', '', '', '', ''];

export function buildRollNumber(digits: RollDigits): string {
  const [y1, y2, s, p1, p2, t1, t2] = digits;
  return `${y1}${y2}VD${s}A${p1}${p2}${t1}${t2}`.toUpperCase();
}

export function normalizeRollInput(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
}

export function parsePastedRoll(raw: string): RollDigits | null {
  const cleaned = normalizeRollInput(raw);

  // Full 10-char roll like 24VD1A6601
  if (cleaned.length === 10 && cleaned.slice(2, 4) === 'VD' && cleaned[5] === 'A') {
    const extracted = [
      cleaned[0],
      cleaned[1],
      cleaned[4],
      cleaned[6],
      cleaned[7],
      cleaned[8],
      cleaned[9],
    ];
    if (extracted.every((ch) => /^[0-9]$/.test(ch))) {
      return extracted as RollDigits;
    }
  }

  // Digits-only paste (7 digits like 2416601)
  const onlyDigits = cleaned.replace(/\D/g, '');
  if (onlyDigits.length > 0 && onlyDigits.length <= 7) {
    const next: RollDigits = ['', '', '', '', '', '', ''];
    for (let i = 0; i < onlyDigits.length; i++) {
      next[i] = onlyDigits[i];
    }
    return next;
  }

  return null;
}

export interface SlotValidation {
  invalidSlots: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  messages: string[];
  isComplete: boolean;
  isValid: boolean;
  rollNumber: string;
}

export function validateRollDigits(digits: RollDigits): SlotValidation {
  const [y1, y2, s, p1, p2, t1, t2] = digits;
  const invalidSlots: [boolean, boolean, boolean, boolean, boolean, boolean, boolean] = [
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ];
  const messages: string[] = [];

  // Year first digit must be '2'
  if (y1 !== '' && y1 !== '2') {
    invalidSlots[0] = true;
    messages.push('Year must be 24, 25, or 26.');
  }

  // Year second digit must be '4', '5', or '6' (and if y1 is set, pair must be allowed)
  if (y2 !== '') {
    if (y1 !== '' && !ALLOWED_YEARS.includes(`${y1}${y2}` as (typeof ALLOWED_YEARS)[number])) {
      invalidSlots[0] = y1 !== '2';
      invalidSlots[1] = true;
      if (!messages.includes('Year must be 24, 25, or 26.')) {
        messages.push('Year must be 24, 25, or 26.');
      }
    } else if (y1 === '' && !['4', '5', '6'].includes(y2)) {
      invalidSlots[1] = true;
      messages.push('Year must be 24, 25, or 26.');
    }
  }

  // Section digit must be '1' or '5'
  if (s !== '' && !ALLOWED_SECTIONS.includes(s as (typeof ALLOWED_SECTIONS)[number])) {
    invalidSlots[2] = true;
    messages.push('Section digit must be 1 or 5.');
  }

  // Suffix prefix (digits 3 & 4) must match allowed prefixes: 66, 05, 01, 03, 25, 02
  const validFirstPrefixDigits = new Set(ALLOWED_SUFFIX_PREFIXES.map((p) => p[0]));
  if (p1 !== '' && !validFirstPrefixDigits.has(p1)) {
    invalidSlots[3] = true;
    messages.push('Allowed branch codes: 66, 05, 01, 03, 25, 02.');
  }

  if (p2 !== '') {
    if (p1 !== '') {
      const pair = `${p1}${p2}`;
      if (!ALLOWED_SUFFIX_PREFIXES.includes(pair as (typeof ALLOWED_SUFFIX_PREFIXES)[number])) {
        invalidSlots[4] = true;
        if (!messages.includes('Allowed branch codes: 66, 05, 01, 03, 25, 02.')) {
          messages.push('Allowed branch codes: 66, 05, 01, 03, 25, 02.');
        }
      }
    } else {
      const validSecondPrefixDigits = new Set(ALLOWED_SUFFIX_PREFIXES.map((p) => p[1]));
      if (!validSecondPrefixDigits.has(p2)) {
        invalidSlots[4] = true;
        if (!messages.includes('Allowed branch codes: 66, 05, 01, 03, 25, 02.')) {
          messages.push('Allowed branch codes: 66, 05, 01, 03, 25, 02.');
        }
      }
    }
  }

  // Final 2 digits must be between 01 and 71
  if (t1 !== '') {
    if (!/^[0-7]$/.test(t1)) {
      invalidSlots[5] = true;
      messages.push('Last two digits must be between 01 and 71.');
    }
  }
  if (t2 !== '') {
    if (!/^[0-9]$/.test(t2)) {
      invalidSlots[6] = true;
      if (!messages.includes('Last two digits must be between 01 and 71.')) {
        messages.push('Last two digits must be between 01 and 71.');
      }
    } else if (t1 !== '') {
      const tail = Number(`${t1}${t2}`);
      if (tail < 1 || tail > 71) {
        invalidSlots[6] = true;
        if (!messages.includes('Last two digits must be between 01 and 71.')) {
          messages.push('Last two digits must be between 01 and 71.');
        }
      }
    }
  }

  const isComplete = digits.every((d) => d.length === 1);
  const rollNumber = buildRollNumber(digits);
  const hasAnyInvalid = invalidSlots.some(Boolean);
  const isValid = isComplete && !hasAnyInvalid && ROLL_NUMBER_REGEX.test(rollNumber);

  return {
    invalidSlots,
    messages,
    isComplete,
    isValid,
    rollNumber,
  };
}
