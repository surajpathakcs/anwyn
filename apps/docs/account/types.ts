// What the screens and your backend say to each other. Nothing here knows which services you use.

/** Why something didn't work, where the screens do more than show the message. */
export type Reason = "signed-out" | "expired" | "too-many" | "wrong-account" | "used" | "not-allowed";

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

/** Your backend, as the screens see it. `api.ts` holds the one in use. */
export interface AccountApi {
  /** Null when nobody is signed in. */
  getSession(): Promise<Session | null>;
  /** Emails a code. Says the same whether or not the address has an account. `again` is the seconds until another can be sent. */
  sendCode(ask: { email: string }): Promise<Result<{ again: number }>>;
  /** Signs them in, making the account if it's new. */
  checkCode(ask: { email: string; code: string }): Promise<Result<Session>>;
  /** `to` is where to send the browser, if the service has a page of its own. */
  continueWith(ask: { way: "google" | "passkey" }): Promise<Result<{ to?: string }>>;
  /** Lets them sign in with this device from now on. */
  addPasskey(): Promise<Result>;
  signOut(): Promise<Result>;

  saveProfile(ask: { name: string }): Promise<Result<Session>>;
  createCompany(ask: { name: string; size: string; use: string }): Promise<Result<Session>>;
  deleteAccount(ask: { email: string }): Promise<Result>;
  listDevices(): Promise<Result<Device[]>>;
  /** One of them, or every one but this. */
  signOutDevice(ask: { id: string | "others" }): Promise<Result<Device[]>>;

  getTeam(): Promise<Result<Team>>;
  /** Errors by address. Those that could be sent are sent. */
  invite(ask: { emails: string[]; role: Role }): Promise<Result<Team>>;
  resendInvite(ask: { id: string }): Promise<Result<Team>>;
  cancelInvite(ask: { id: string }): Promise<Result<Team>>;
  changeRole(ask: { id: string; role: Role }): Promise<Result<Team>>;
  removeMember(ask: { id: string }): Promise<Result<Team>>;
  /** Null for a link that never was. */
  getInvitation(ask: { token: string }): Promise<Invitation | null>;
  acceptInvitation(ask: { token: string }): Promise<Result<Session>>;

  getBilling(): Promise<Result<Billing>>;
  /** `to` is the payment page, when something has to be paid or a card added. Without it, the change is made. */
  changePlan(ask: { plan: PlanId; every: Every }): Promise<Result<{ to?: string }>>;
  /** `to` is the page where a card is added or changed. */
  changeCard(): Promise<Result<{ to: string }>>;
  /** Stops at the end of what's paid. */
  cancelPlan(ask: { why: string }): Promise<Result<Billing>>;
  resumePlan(): Promise<Result<Billing>>;
}
