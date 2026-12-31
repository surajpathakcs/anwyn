// What makes a password good enough, for the screens and your server alike. Length counts and fussy rules don't: this
// follows NIST SP 800-63B-4 and OWASP, which ask for 15 characters where a password is all that's needed to get in.
import { product } from "./base";

/** Fifteen, or eight if you also ask for something else each time, such as a code. */
export const shortest = 15;
/** Room for any sentence. More would only make your server work. */
export const longest = 200;

const common = [
  ..."password passwort passw0rd p4ssword welcome admin administrator letmein login changeme secret master".split(" "),
  ..."iloveyou sunshine princess football baseball superman batman dragon monkey shadow whatever trustno1".split(" "),
  ..."starwars computer internet samsung michael charlie jennifer liverpool chelsea arsenal hello test guest".split(
    " ",
  ),
  ..."thisismypassword correcthorsebatterystaple passwordpassword".split(" "),
];
const rows = [
  "01234567890123456789",
  "abcdefghijklmnopqrstuvwxyz",
  "qwertyuiopasdfghjklzxcvbnm",
  "1qaz2wsx3edc4rfv5tgb6yhn",
];
const runs = [...rows, ...rows.map((row) => [...row].reverse().join(""))];

/** What people see as one character counts as one, however it's stored. */
export const lengthOf = (password: string): number => [...password.normalize("NFC")].length;

/** Follows a row of keys or the alphabet, is one character over and over, or is a year. */
const isRun = (part: string): boolean =>
  runs.some((row) => row.includes(part)) || new Set(part).size === 1 || /^\d{1,4}$/.test(part);
/** "abcabcabc": the same few characters, again and again. */
const isRepeat = (flat: string): boolean =>
  [1, 2, 3, 4, 5, 6, 7, 8].some(
    (size) => flat.length >= size * 2 && [...flat].every((letter, at) => at < size || letter === flat[at - size]),
  );
/** Whether nothing is left once the word is taken out, but runs. */
const isOnly = (flat: string, word: string): boolean =>
  (word ? flat.split(word) : [flat]).flatMap((part) => part.match(/\d+|\D+/g) ?? []).every(isRun);
/** Without its spaces, signs and capitals. One that is nothing but signs is left as it is. */
function flatten(text: string): string {
  const plain = text.normalize("NFKC").toLowerCase();
  return plain.replace(/[^\p{L}\p{N}]/gu, "") || plain;
}

/**
 * What's wrong with a new password, in words to show beside the field, or null. The whole of it is judged, never a part:
 * a common word among others is fine.
 */
export function passwordProblem(password: string, email = ""): string | null {
  if (!password) return "Please choose a password";
  const length = lengthOf(password);
  if (length < shortest) {
    return `That's ${String(length)} ${length === 1 ? "character" : "characters"}. It needs ${String(shortest)} or more.`;
  }
  if (length > longest) return `That's more than ${String(longest)} characters. Make it a little shorter.`;
  const flat = flatten(password);
  if (isRepeat(flat) || isOnly(flat, "") || common.some((word) => flat.includes(word) && isOnly(flat, word))) {
    return "That's one of the first a stranger would try. Put a few unrelated words together.";
  }
  const theirs = [email, ...email.split(/[@.]/), product.name].map(flatten).filter((word) => word.length > 2);
  if (theirs.some((word) => isOnly(flat, word))) return "That's too close to your email or our name. Use other words.";
  return null;
}
