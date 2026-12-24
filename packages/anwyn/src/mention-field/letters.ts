// Where a word begins and ends. Pure.

/** Scripts that are written without spaces, or put what belongs to a name straight after it, as in "田中さん". */
const UNSPACED = String.raw`\p{scx=Han}\p{scx=Hira}\p{scx=Kana}\p{scx=Hang}\p{scx=Thai}\p{scx=Laoo}\p{scx=Khmr}\p{scx=Mymr}`;

const BEGINS = new RegExp(String.raw`(?:^|[\s\p{Ps}\p{Pi}"'${UNSPACED}])$`, "u");
const GOES_ON = new RegExp(String.raw`^(?![${UNSPACED}])[\p{L}\p{M}\p{N}_]`, "u");

/** A name may be asked for here: not in an address such as ana@example.com. */
export const beginsAt = (text: string, at: number): boolean => BEGINS.test(text.slice(Math.max(0, at - 2), at));

/** The letter here would be read as one word with what's before it. */
export const goesOnAt = (text: string, at: number): boolean => GOES_ON.test(text.slice(at, at + 2));
