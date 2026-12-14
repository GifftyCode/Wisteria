/**
 * Fair Review: while a team is still deciding who to shortlist, the server withholds
 * who each candidate is. Every rule about what is withheld lives here.
 */
const hiddenStages = ["applied", "screening"];

export const isHidden = (organisation: { fairReview: boolean }, stage: string) =>
  organisation.fairReview && hiddenStages.includes(stage);

/** A stable stand-in, so colleagues can still talk about the same person. */
export const alias = (applicationId: string) => `Candidate ${applicationId.slice(0, 4).toUpperCase()}`;

export type Identity = { name: string; email: string; phone?: string | null; link?: string | null };

const mask = "[hidden]";
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wholeWord = (text: string) => new RegExp(`(?<![\\p{L}\\p{N}])${escape(text)}(?![\\p{L}\\p{N}])`, "giu");

const place = "(?:University|Polytechnic|College|Institute|Academy|Secondary School|High School|Grammar School)";
const word = "\\p{Lu}[\\p{L}'&.-]*";
const school = new RegExp(
  `(?:${word}[ \\t]+){0,4}${place}(?:[ \\t]+of(?:[ \\t]+(?:and[ \\t]+)?${word}){1,4}(?:,[ \\t]*${word})?)?`,
  "gu",
);

/** Lines such as "Date of birth: ...", which have no place in a hiring decision. */
const personalLine =
  /^([ \t]*(?:name|full name|date of birth|d\.?o\.?b|age|sex|gender|marital status|religion|nationality|state of origin|home town|address)[ \t]*:).*$/gim;

/**
 * Takes identifying details out of free text. It works from patterns and from what the
 * candidate typed, so it can miss things; the screen says so.
 */
export function redact(text: string, { name, email, phone, link }: Identity) {
  let result = text
    .replace(personalLine, `$1 ${mask}`)
    .replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/gu, mask)
    .replace(/\b(?:https?:\/\/|www\.)\S+|\b(?:linkedin|github|twitter|x|behance|instagram|facebook)\.com\/\S*/gi, mask)
    // Nine digits or more, so that "2019 - 2023" survives.
    .replace(/\+?\(?\d(?:[ \t().-]*\d){8,}/g, mask)
    .replace(school, mask);

  for (const value of [email, phone, link]) {
    if (value) result = result.replace(new RegExp(escape(value), "giu"), mask);
  }
  for (const part of name.split(/[\s,.]+/).filter((item) => item.length > 1)) {
    result = result.replace(wholeWord(part), mask);
  }
  return result;
}
