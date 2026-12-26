// The only file that knows where anything comes from. Everything here is invented and kept in memory, so it is as it was
// after a reload. Keep the names and the types, fill each function with a call to your own API, and the pages follow.
//
// A function that can't do its work throws, and the page offers another try. When the visitor can put something right,
// it returns what to say, by the name of the field.

import type { DataTablePart, DataTableQuery } from "anwyn/data-table";

export const company = { name: "Larkfield", owner: "Nell Ashby", email: "nell@larkfield.example" };

export const plans = [
  { id: "solo", name: "Solo", price: 19, seats: 1 },
  { id: "clinic", name: "Clinic", price: 59, seats: 8 },
  { id: "group", name: "Group", price: 149, seats: 30 },
] as const;
export type PlanId = (typeof plans)[number]["id"];
export const planOf = (id: PlanId) => plans.find((plan) => plan.id === id) ?? plans[0];

/** Nobody pays during a trial, or while they are paused. */
const priceOf = (plan: PlanId, status: Status) => (status === "Trial" || status === "Paused" ? 0 : planOf(plan).price);

export const statuses = ["Active", "Trial", "Past due", "Paused"] as const;
export type Status = (typeof statuses)[number];

export interface Customer {
  id: string;
  name: string;
  contact: string;
  email: string;
  plan: PlanId;
  status: Status;
  /** The day they joined, as "2026-12-26". */
  since: string;
  /** What they pay a month, in pounds. */
  monthly: number;
}

export interface Person {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** They haven't answered the invitation yet. */
  invited?: boolean;
}
export const roles = ["Owner", "Admin", "Member"] as const;
export type Role = (typeof roles)[number];

export interface Workspace {
  name: string;
  email: string;
  plan: PlanId;
  seats: number;
  letters: Record<LetterId, boolean>;
}
export const letterKinds = [
  { id: "failed", label: "A payment fails", hint: "As soon as it happens" },
  { id: "joined", label: "A customer joins", hint: "Once a day, together" },
  { id: "week", label: "The week in numbers", hint: "On Monday morning" },
] as const;
export type LetterId = (typeof letterKinds)[number]["id"];

export interface Overview {
  months: { month: string; revenue: number; hoped: number }[];
  revenue: Figure;
  customers: Figure;
  joined: Figure;
  left: Figure;
  plans: { id: PlanId; name: string; value: number }[];
  due: Customer[];
}
export interface Figure {
  now: number;
  was: number;
  line: number[];
}

/** What to say, by the name of the field, or nothing when it worked. */
export type Problems = Record<string, string> | undefined;

// What the pages ask for.

export async function getOverview(months: number, signal?: AbortSignal): Promise<Overview> {
  await wait(signal);
  const paying = customers.filter((customer) => customer.status !== "Trial" && customer.status !== "Paused");
  const all = calendar.map((month) => {
    const here = paying.filter((customer) => customer.since.slice(0, 7) <= month.id);
    return {
      month: month.name,
      revenue: here.reduce((sum, customer) => sum + customer.monthly, month.gone),
      customers: here.length,
      joined: here.filter((customer) => customer.since.startsWith(month.id)).length,
      left: month.left,
    };
  });
  const shown = all.slice(-months);
  const figure = (key: "revenue" | "customers" | "joined" | "left"): Figure => ({
    now: all[all.length - 1][key],
    was: all[all.length - 2][key],
    line: shown.map((month) => month[key]),
  });
  const first = shown[0].revenue;
  const last = shown[shown.length - 1].revenue;
  return {
    months: shown.map(({ month, revenue }, i) => ({
      month,
      revenue,
      hoped: Math.round((first + ((last * 1.03 - first) * i) / (shown.length - 1)) / 50) * 50,
    })),
    revenue: figure("revenue"),
    customers: figure("customers"),
    joined: figure("joined"),
    left: figure("left"),
    plans: [...plans].reverse().map(({ id, name }) => ({
      id,
      name,
      value: paying.filter((customer) => customer.plan === id).reduce((sum, customer) => sum + customer.monthly, 0),
    })),
    due: customers.filter((customer) => customer.status === "Past due").slice(0, 4),
  };
}

/** Your database would do this. What it is asked for comes from the browser, so allow only the columns you know. */
export async function getCustomers(query: DataTableQuery, signal?: AbortSignal): Promise<DataTablePart<Customer>> {
  await wait(signal);
  const words = query.search.toLowerCase().split(/\s+/).filter(Boolean);
  const { plan, status, since } = query.filters;
  const found = customers.filter((customer) => {
    const text = `${customer.name} ${customer.contact} ${customer.email}`.toLowerCase();
    return (
      words.every((word) => text.includes(word)) &&
      (plan?.kind !== "choice" || plan.values.includes(customer.plan)) &&
      (status?.kind !== "choice" || status.values.includes(customer.status)) &&
      (since?.kind !== "date" ||
        ((!since.from || customer.since >= since.from) && (!since.to || customer.since <= since.to)))
    );
  });
  const by = (["name", "contact", "plan", "status", "monthly", "since"] as const).find(
    (column) => column === query.sort?.column,
  );
  if (by) {
    const way = query.sort?.direction === "desc" ? -1 : 1;
    found.sort((a, b) => way * (by === "monthly" ? a[by] - b[by] : a[by].localeCompare(b[by])));
  }
  return { rows: found.slice(query.offset, query.offset + query.limit), total: found.length };
}

export async function addCustomer(data: FormData): Promise<Problems> {
  await wait();
  const email = text(data, "email").toLowerCase();
  if (customers.some((customer) => customer.email === email)) return { email: "Another customer has this address." };
  const plan = planOf(text(data, "plan") as PlanId);
  const customer: Customer = {
    id: `new-${String(customers.length)}`,
    name: text(data, "name"),
    contact: text(data, "contact"),
    email,
    plan: plan.id,
    status: "Trial",
    since: today,
    monthly: 0,
  };
  customers = [customer, ...customers];
}

/** Gives back the customer as it now is. */
export async function changeCustomer(id: string, change: { plan?: PlanId; status?: Status }): Promise<Customer> {
  await wait();
  const old = customers.find((customer) => customer.id === id);
  if (!old) throw new Error("No such customer");
  const next = { ...old, ...change };
  next.monthly = priceOf(next.plan, next.status);
  customers = customers.map((customer) => (customer.id === id ? next : customer));
  return next;
}

export async function sendReminders(ids: readonly string[]): Promise<number> {
  await wait();
  return ids.length;
}

export async function getSettings(_: null, signal?: AbortSignal): Promise<{ workspace: Workspace; people: Person[] }> {
  await wait(signal);
  return { workspace, people };
}

export async function saveWorkspace(change: Partial<Workspace>): Promise<Workspace> {
  await wait();
  workspace = { ...workspace, ...change };
  return workspace;
}

export async function invite(data: FormData): Promise<Problems> {
  await wait();
  const email = text(data, "email").toLowerCase();
  if (people.some((person) => person.email === email)) return { email: "They are in the team already." };
  if (people.length >= workspace.seats) return { email: "Every seat is taken. Choose a larger plan first." };
  const role = roles.find((each) => each === text(data, "role")) ?? "Member";
  people = [...people, { id: email, name: email, email, role: role === "Owner" ? "Admin" : role, invited: true }];
}

export async function changeRole(id: string, role: Role): Promise<Person[]> {
  await wait();
  people = people.map((person) => (person.id === id ? { ...person, role } : person));
  return people;
}

export async function removePerson(id: string): Promise<Person[]> {
  await wait();
  people = people.filter((person) => person.id !== id);
  return people;
}

// From here on it is all make-believe, and goes when your API comes.

/** Set by "Pretend the server is down" in the search box, to see what every page does then. */
export const pretend = { down: false };

function wait(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (pretend.down) reject(new Error("The server is down"));
      else resolve();
    }, 450);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("No longer wanted", "AbortError"));
    });
  });
}

const text = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};

const today = "2026-12-18";
const calendar = Array.from({ length: 12 }, (_, i) => ({
  id: `2026-${String(i + 1).padStart(2, "0")}`,
  name: new Date(Date.UTC(2026, i, 1)).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
  left: [2, 1, 3, 2, 2, 4, 3, 1, 2, 3, 4, 2][i],
  /** What customers who have left since then were paying. */
  gone: [1180, 620, 940, 1390, 1050, 480, 760, 1240, 690, 330, 0, 0][i],
}));

const places =
  "Harbour,Millbrook,Oakhill,Station Road,Westgate,Brackenbury,Fernside,Queen Street,Elmbridge,Northfield,Castle View,Riverside,Hollybank,Marlow,Kingsway,Thornbury,Ashdown,Priory Lane,Seaton,Longmeadow,Beechwood".split(
    ",",
  );
const kinds =
  "Physiotherapy,Dental,Osteopathy,Vets,Eye Care,Podiatry,Hearing,Sports Clinic,Wellbeing,Acupuncture".split(",");
const given =
  "Amara,Ben,Chidi,Dilys,Ewan,Farah,Greta,Hamish,Imogen,Jonah,Kavya,Leona,Mateus,Niamh,Omar,Petra,Rhys,Sunita,Tomasz,Una,Wen".split(
    ",",
  );
const family =
  "Okafor,Pritchard,Lindqvist,Haddad,Marsh,Banerjee,Costa,Fairley,Novak,Quigley,Rowe,Sutherland,Tran,Vale,Whitlock,Yilmaz,Abbott".split(
    ",",
  );

let customers: Customer[] = Array.from({ length: 186 }, (_, i) => {
  const place = places[i % places.length];
  const kind = kinds[((i % places.length) * 7 + Math.floor(i / places.length)) % kinds.length];
  const contact = `${given[(i * 5) % given.length]} ${family[(i * 11) % family.length]}`;
  const plan = (["clinic", "solo", "clinic", "group", "solo", "clinic", "solo"] as const)[(i * 3) % 7];
  const status: Status = i % 23 === 4 ? "Past due" : i % 19 === 7 ? "Paused" : i < 3 ? "Trial" : "Active";
  // The newest first. Half of them came before this year.
  const day = new Date(Date.UTC(2026, 11, 17) - (i * 3.4 + (i * i) / 55) * 86_400_000);
  return {
    id: `c${String(i + 1)}`,
    name: `${place} ${kind}`,
    contact,
    email: `${contact.split(" ")[0]}@${place}${kind}.example`.toLowerCase().replaceAll(" ", ""),
    plan,
    status,
    since: day.toISOString().slice(0, 10),
    monthly: priceOf(plan, status),
  };
});

let people: Person[] = [
  { id: "nell", name: company.owner, email: company.email, role: "Owner" },
  { id: "tunde", name: "Tunde Bakare", email: "tunde@larkfield.example", role: "Admin" },
  { id: "marit", name: "Marit Solberg", email: "marit@larkfield.example", role: "Member" },
  { id: "joss", name: "joss@larkfield.example", email: "joss@larkfield.example", role: "Member", invited: true },
];

let workspace: Workspace = {
  name: company.name,
  email: "accounts@larkfield.example",
  plan: "clinic",
  seats: planOf("clinic").seats,
  letters: { failed: true, joined: false, week: true },
};
