/** Where these pages live. Change it if you move the folder. */
export const base = "/templates/account";
/** Where people go once they're in: the first page of your own product. */
export const inside = "/templates/starter/app";

export const product = { name: "Farland", photo: "/samples/p1050.jpg", photoAlt: "Sea stacks in a green bay" };

/** The ways in, besides a code by email, which is always there. Set one to false and no screen mentions it. */
export const ways: Record<"password" | "google" | "passkey", boolean> = { password: true, google: true, passkey: true };
