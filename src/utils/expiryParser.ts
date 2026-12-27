const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

type Candidate = { index: number; iso: string };

const pad = (n: number) => String(n).padStart(2, "0");

function monthEnd(year: number, month: number): string {
  const last = new Date(year, month, 0).getDate();
  return `${year}-${pad(month)}-${pad(last)}`;
}

function fullYear(y: number) {
  return y < 100 ? 2000 + y : y;
}

export function extractExpiryDate(raw: string): string | null {
  // OCR sometimes reads "/" as "|"
  const text = raw.toUpperCase().replace(/\|/g, "/");
  let work = text;
  const all: Candidate[] = [];

  const passes: [RegExp, (m: RegExpMatchArray) => string | null][] = [
    // 15/08/2027
    [
      /\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](20\d{2})\b/g,
      (m) => {
        const d = +m[1],
          mo = +m[2],
          y = +m[3];
        if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
        return `${y}-${pad(mo)}-${pad(d)}`;
      },
    ],
    // 2027-08
    [
      /\b(20\d{2})\s*[\/\-.]\s*(0?[1-9]|1[0-2])\b/g,
      (m) => monthEnd(+m[1], +m[2]),
    ],
    // 08/2027
    [
      /\b(0?[1-9]|1[0-2])\s*[\/\-.]\s*(20\d{2})\b/g,
      (m) => monthEnd(+m[2], +m[1]),
    ],
    // AUG 2027, AUG-27
    [
      new RegExp(
        `\\b(${MONTHS.join("|")})[A-Z]*[\\s.,\\-\\/]*(20\\d{2}|\\d{2})\\b`,
        "g",
      ),
      (m) => monthEnd(fullYear(+m[2]), MONTHS.indexOf(m[1]) + 1),
    ],
    // 08/27 (only / or - so doses like 1.25 mg are ignored)
    [
      /\b(0?[1-9]|1[0-2])\s*[\/\-]\s*(\d{2})\b(?![\/\-.]?\d)/g,
      (m) => monthEnd(2000 + +m[2], +m[1]),
    ],
  ];

  for (const [regex, build] of passes) {
    for (const m of work.matchAll(regex)) {
      const iso = build(m);
      if (!iso) continue;
      const idx = m.index ?? 0;
      all.push({ index: idx, iso });
      // blank out the match so later passes don't match inside it
      work =
        work.slice(0, idx) +
        " ".repeat(m[0].length) +
        work.slice(idx + m[0].length);
    }
  }

  if (all.length === 0) return null;

  // Prefer the first date after an "EXP" / "USE BY" label
  const label = text.search(/EXP|USE BY|BEST BEFORE/);
  if (label >= 0) {
    const after = all
      .filter((c) => c.index >= label)
      .sort((a, b) => a.index - b.index);
    if (after.length > 0) return after[0].iso;
  }

  // Otherwise take the latest date (the manufacturing date is usually earlier)
  all.sort((a, b) => a.iso.localeCompare(b.iso));
  return all[all.length - 1].iso;
}
