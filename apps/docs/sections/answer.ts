/** What your function says when something didn't go through. */
export interface Answer {
  /** What's wrong with each field, by its name. It's shown beside the field. */
  errors?: Record<string, string>;
  /** Anything else, in words for the visitor: "Those nights have just gone." */
  message?: string;
}

/** Your function: call an API, a server function, anything. Return nothing once it's done, and throw if it failed. */
export type Send<Data> = (data: Data) => Promise<Answer | void>;
