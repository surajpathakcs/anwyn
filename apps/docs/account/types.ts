// What the screens and your backend say to each other. Nothing here knows which services you use.

/**
 * Why something didn't work, where the screens do more than show the message. "stale" means they signed in too long ago to
 * change how their account is opened: they're asked to sign in once more, and then it carries on.
 */
export type Reason = "signed-out" | "stale" | "expired" | "too-many" | "wrong-account" | "used" | "not-allowed";

/**
 * What every call answers. For something the person can put right, answer with `ok: false`: `errors` go beside the fields of
 * those names, and `message` above the button. Reject only when the call itself broke, such as a lost connection.
 */
export type Result<T = undefined> =
  { ok: true; data: T } | { ok: false; reason?: Reason; message?: string; errors?: Record<string, string> };

export type Role = "owner" | "admin" | "member";
export type PlanId = "solo" | "team" | "studio";
export type Every = "month" | "year";

export interface User {
  id: string;
  /** Empty until they've told us. */
  name: string;
  email: string;
  /** Whether they've chosen a password. Leave it out if you don't offer them. */
  hasPassword?: boolean;
}
export interface Company {
  id: string;
  name: string;
}
export interface Session {
  user: User;
  /** Null until they've made or joined one: send them through the first steps. */
  company: Company | null;
  role: Role;
}

export interface Member extends User {
  role: Role;
  /** When they were last here, as an ISO time. */
  seen: string;
}
export interface Invite {
  id: string;
  email: string;
  role: Role;
  /** ISO times. */
  sent: string;
  expires: string;
}
export interface Team {
  members: Member[];
  invites: Invite[];
  /** How many the plan has room for, invites included. */
  seats: number;
}
/** An invite as the person who got it sees it, before they're signed in. */
export interface Invitation {
  company: string;
  /** Who sent it. */
  by: string;
  role: Role;
  email: string;
  state: "open" | "expired" | "used";
}

export type BillingStatus = "trial" | "active" | "past-due" | "ending" | "ended";
export interface Invoice {
  id: string;
  /** An ISO day. */
  day: string;
  /** In the currency's smallest unit, such as pence. */
  amount: number;
  status: "paid" | "due" | "failed";
  url: string;
}
export interface Billing {
  plan: PlanId;
  every: Every;
  status: BillingStatus;
  /** When the trial ends, the next payment is due or access stops, by `status`. An ISO day. */
  until: string;
  /** It stops at `until`. With "past-due", the payment that failed is still owed. */
  isEnding?: boolean;
  card: { brand: string; last4: string; expires: string } | null;
  invoices: Invoice[];
}

export interface Device {
  id: string;
  /** Such as "Chrome on Windows". */
  name: string;
  place: string;
  seen: string;
  isThis: boolean;
}

/** A passkey that signs them in. */
export interface Passkey {
  id: string;
  /** What keeps it, such as "iCloud Keychain". */
  name: string;
  /** An ISO time, or "" if it isn't known. */
  added: string;
}

/** Your backend, as the screens see it. `api.ts` holds the one in use. */
export interface AccountApi {
  /** Null when nobody is signed in. */
  getSession(): Promise<Session | null>;
  /** Emails a code. Says the same whether or not the address has an account. `again` is the seconds until another can be sent. */
  sendCode(ask: { email: string }): Promise<Result<{ again: number }>>;
  /** Signs them in, making the account if it's new. */
  checkCode(ask: { email: string; code: string }): Promise<Result<Session>>;
  /** Signs them in. Answers the same, and as slowly, for a wrong password and an address you don't know. */
  checkPassword(ask: { email: string; password: string }): Promise<Result<Session>>;
  /** Emails a link to `/reset?token=`. Says the same whether or not the address has an account. */
  sendReset(ask: { email: string }): Promise<Result<{ again: number }>>;
  /** Whose link it is, so a password manager knows what it's saving. The link still works afterwards. */
  openReset(ask: { token: string }): Promise<Result<{ email: string }>>;
  /** Saves the password, uses up the link, signs out every other device and signs this one in. */
  resetPassword(ask: { token: string; password: string }): Promise<Result<Session>>;
  /**
   * `to` is where to send the browser, if the service has a page of its own. `back` is the page of yours it should send them
   * back to.
   */
  continueWith(ask: { way: "google" | "passkey"; back?: string }): Promise<Result<{ to?: string }>>;
  /** Lets them sign in with this device from now on. */
  addPasskey(): Promise<Result>;
  listPasskeys(): Promise<Result<Passkey[]>>;
  /** It stops working at once. This needs a recent sign-in, and their email says it happened. */
  removePasskey(ask: { id: string }): Promise<Result<Passkey[]>>;
  signOut(): Promise<Result>;

  saveProfile(ask: { name: string }): Promise<Result<Session>>;
  /** Their first password, which needs a recent sign-in, or a new one, which needs `current` and signs out other devices. */
  savePassword(ask: { current?: string; password: string }): Promise<Result<Session>>;
  /** Emails a code to the new address. It needs a recent sign-in, and doesn't say if the address is taken. */
  sendEmailChange(ask: { email: string }): Promise<Result<{ again: number }>>;
  /** Moves the account to the new address, and tells the old one. */
  changeEmail(ask: { email: string; code: string }): Promise<Result<Session>>;
  createCompany(ask: { name: string; size: string; use: string }): Promise<Result<Session>>;
  /** Refused while others would be left in a company with no owner. */
  deleteAccount(ask: { email: string }): Promise<Result>;
  listDevices(): Promise<Result<Device[]>>;
  /** One of them, or every one but this. */
  signOutDevice(ask: { id: string | "others" }): Promise<Result<Device[]>>;

  getTeam(): Promise<Result<Team>>;
  /** Errors by address. Those that could be sent are sent. */
  invite(ask: { emails: string[]; role: Role }): Promise<Result<Team>>;
  resendInvite(ask: { id: string }): Promise<Result<Team>>;
  cancelInvite(ask: { id: string }): Promise<Result<Team>>;
  /** Only an owner can make someone an owner. There can be several. */
  changeRole(ask: { id: string; role: Role }): Promise<Result<Team>>;
  removeMember(ask: { id: string }): Promise<Result<Team>>;
  /** Null for a link that never was. */
  getInvitation(ask: { token: string }): Promise<Invitation | null>;
  acceptInvitation(ask: { token: string }): Promise<Result<Session>>;

  /** Only an owner gets the card and the invoices, and only an owner can change any of it. */
  getBilling(): Promise<Result<Billing>>;
  /** `to` is the payment page, when something has to be paid or a card added. Without it, the change is made. */
  changePlan(ask: { plan: PlanId; every: Every }): Promise<Result<{ to?: string }>>;
  /** `to` is the page where a card is changed. A trial has none: the card is added by choosing a plan. */
  changeCard(): Promise<Result<{ to: string }>>;
  /** Stops at the end of what's paid. A trial ends by itself, so there's nothing to cancel. */
  cancelPlan(ask: { why: string }): Promise<Result<Billing>>;
  resumePlan(): Promise<Result<Billing>>;
}
