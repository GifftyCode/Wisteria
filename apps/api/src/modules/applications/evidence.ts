/**
 * Evidence Lens: for each thing a job asks for, the line a candidate wrote that bears on it.
 * It matches words, not meaning. It never scores, ranks or rejects anyone.
 */
export type Source = "cv" | "message";

export type Evidence = {
  requirement: string;
  status: "found" | "unclear" | "missing";
  quote: string | null;
  source: Source | null;
  note: string;
};

/** Words that say how much of something is wanted, not what. */
const filler = new Set(
  (
    "a an and the of in on to with for at as is are be being have has you your our we or least minimum plus " +
    "experience experienced year years yrs strong good excellent great solid proven knowledge understanding " +
    "ability able skill skills working familiar familiarity proficiency proficient using use used must should " +
    "preferred required desirable relevant professional"
  ).split(" "),
);

/** Different spellings of one thing. Add your industry's here. */
const sameAs: Record<string, string> = {
  js: "javascript",
  ts: "typescript",
  postgres: "postgresql",
  "reactjs": "react",
  "react.js": "react",
  nodejs: "node.js",
  accessible: "accessibility",
  maths: "mathematics",
  math: "mathematics",
};

/** Treats "managed", "managing" and "management" as one word. */
function stem(word: string) {
  const known = sameAs[word] ?? word;
  if (/[^\p{L}]/u.test(known) || known.endsWith("ss") || known.length < 4) return known;
  return known.replace(/(?:ment|ing|ed|es|s)$/, (end) => (known.length - end.length >= 3 ? "" : end)).replace(/e$/, "");
}

const words = (text: string) =>
  (text.toLowerCase().replace(/\b(front|back)[- ]end\b/g, "$1end").match(/[\p{L}\p{N}][\p{L}\p{N}+#.]*/gu) ?? []).map(
    (word) => word.replace(/\.+$/, ""),
  );

const terms = (text: string) => words(text).filter((word) => !filler.has(word) && !/^\d+\+?$/.test(word));

type Line = { text: string; source: Source; stems: Set<string> };

const linesOf = (text: string | null, source: Source): Line[] =>
  (text ?? "")
    .split(/\n+|(?<=[.!?])\s+(?=\p{Lu})/u)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => ({ text: line.slice(0, 300), source, stems: new Set(words(line).map(stem)) }));

const isList = (line: string) => /^(?:key |technical )?(?:skills|tools|technologies)\b/i.test(line) || line.split(",").length > 3;
const isHope = (line: string) => /\b(?:learning|keen|eager|interested in|hoping|would like|want to|no experience)\b/i.test(line);
const hasDates = (line: string) => /\b(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:(?:19|20)\d{2}|present|now|date)|\byears?\b/i.test(line);

function assess(requirement: string, lines: Line[]): Evidence {
  const years = /(\d+)\s*\+?\s*(?:years?|yrs?)/i.exec(requirement)?.[1];
  const result = (status: Evidence["status"], line: Line | undefined, note: string): Evidence => ({
    requirement,
    status,
    quote: line?.text ?? null,
    source: line?.source ?? null,
    note,
  });
  const missing = result("missing", undefined, "These words are not in what they sent. Ask before assuming.");

  // "React or Vue" is met by either.
  const choices = requirement.split(/\bor\b|\//i).map(terms).filter((choice) => choice.length > 0);
  if (choices.length === 0) {
    const dated = years ? lines.find((line) => hasDates(line.text)) : undefined;
    if (dated) return result("unclear", dated, `Check that their dates add up to ${years} years.`);
    return years ? missing : result("unclear", undefined, "This one needs a person to judge.");
  }

  const matches = lines.flatMap((line) =>
    choices.map((choice) => {
      const seen = choice.filter((term) => line.stems.has(stem(term)));
      const weak = isHope(line.text) || isList(line.text);
      const share = seen.length / choice.length;
      return { line, share, weak, unseen: choice.filter((term) => !seen.includes(term)) };
    }),
  );
  const best = matches
    .filter((match) => match.share > 0)
    .sort((a, b) => b.share - a.share || Number(a.weak) - Number(b.weak))[0];
  if (!best) return missing;

  if (best.share < 1) return result("unclear", best.line, `Only part of this is here. Not seen: ${best.unseen.join(", ")}.`);
  if (isHope(best.line.text)) return result("unclear", best.line, "Mentioned as something they hope to do.");
  if (isList(best.line.text)) return result("unclear", best.line, "Listed, but not shown in use. Worth asking about.");
  if (years) return result("unclear", best.line, `Mentioned. Check it covers ${years} years.`);
  return result("found", best.line, "Mentioned in their own words.");
}

export function findEvidence(requirements: string[], cv: string | null, message: string | null) {
  const lines = [...linesOf(cv, "cv"), ...linesOf(message, "message")];
  return requirements.map((requirement) => assess(requirement, lines));
}
