"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Button } from "anwyn/button";
import { confirm } from "anwyn/confirm";
import { Dialog } from "anwyn/dialog";
import { Skeleton } from "anwyn/skeleton";
import { toast } from "anwyn/toast";
import "anwyn/button.css";
import "anwyn/confirm.css";
import "anwyn/dialog.css";
import "anwyn/skeleton.css";
import "anwyn/toast.css";
import { useAccount } from "@/account/session";
import { dayFrom, dayText } from "./amounts";
import { invoices } from "./base";
import { deleteDraft, getInvoice, setPaid, type Invoice } from "./data";
import { GoingButton, useLanding } from "./landing";
import { Paper } from "./paper";
import { Failed, StatusBadge } from "./parts";
import { useFailed } from "./use-failed";
import { useLoad } from "./use-load";
import { useRemind } from "./use-remind";

interface InvoicePanelProps {
  /** Null, and it's closed. */
  id: string | null;
  onClose: () => void;
  /** Something about it is different now, so the table should ask again. */
  onChange: () => void;
}

/** One invoice at the side of the table: how it looks, what has happened to it, and what can be done next. */
export function InvoicePanel({ id, onClose, onChange }: InvoicePanelProps) {
  // Kept while the panel closes, so that it doesn't empty on its way out.
  const [shown, setShown] = useState(id);
  if (id && id !== shown) setShown(id);
  return (
    <Dialog open={id !== null} onClose={onClose} side="right" title="Invoice" className="[--anwyn-dialog-width:30rem]">
      {shown ? <Details key={shown} id={shown} onClose={onClose} onChange={onChange} /> : null}
    </Dialog>
  );
}

const blank: Invoice = {
  id: "",
  number: "0000",
  client: "A client",
  email: "someone@example.com",
  lines: [{ what: "What it’s for", amount: 100_000 }],
  total: 100_000,
  status: "sent",
  due: "2026-01-01",
  sent: "2026-01-01",
  reminded: null,
  paid: null,
};

function Details({ id, onClose, onChange }: { id: string; onClose: () => void; onChange: () => void }) {
  const { session, ask } = useAccount();
  const load = useCallback(() => getInvoice(id), [id]);
  const { data, failed, again } = useLoad(load);
  const changed = useCallback(() => {
    again();
    onChange();
  }, [again, onChange]);
  const remind = useRemind(changed);
  const say = useFailed();
  // Opened by the address, there is no button to go back to.
  useLanding("content");
  if (failed && data === undefined) return <Failed again={again} />;
  if (data === null) {
    return <p className="py-6 text-pretty text-muted-foreground">It isn’t here any more, or it isn’t yours to see.</p>;
  }
  const invoice = data ?? blank;

  async function pay(isPaid: boolean): Promise<void> {
    const answer = await ask(() => setPaid(id, isPaid));
    if (!answer.ok) {
      say("That wasn’t saved", answer);
      throw new Error("Not saved");
    }
    changed();
    toast.done(isPaid ? `${invoice.client} has paid` : "Waiting to be paid again");
  }
  async function remove(): Promise<void> {
    const isGone = await confirm({
      title: "Delete this draft?",
      text: "It hasn’t been sent, so nobody will miss it.",
      action: "Delete",
      danger: true,
      onConfirm: async () => {
        const answer = await ask(() => deleteDraft(id));
        if (!answer.ok) throw new Error(answer.message ?? "It’s still here. Please try again.");
      },
    });
    if (!isGone) return;
    onClose();
    onChange();
    toast.done("The draft is deleted");
  }

  const happened = [
    ["Sent", invoice.sent],
    ["Reminded", invoice.reminded],
    ["Paid", invoice.paid],
  ].filter((one): one is [string, string] => one[1] !== null);
  return (
    <Skeleton loading={!data} label="Loading the invoice">
      <div
        id="standing"
        tabIndex={-1}
        className="outline-none mb-5 flex min-h-7 flex-wrap items-center gap-x-4 gap-y-1"
      >
        <StatusBadge status={invoice.status} />
        {happened.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            {happened
              .map(([what, day], i) => `${i ? what.toLowerCase() : what} ${day === dayFrom() ? "today" : dayText(day)}`)
              .join(", ")}
          </p>
        ) : null}
      </div>
      <div className="-mx-1 rounded-3xl bg-foreground/5 p-3 sm:p-4">
        <Paper {...invoice} from={session?.company?.name ?? ""} />
      </div>
      <div className="mt-6 grid gap-2">
        {invoice.status === "draft" ? (
          <>
            <Button as={Link} href={`${invoices}/new?draft=${id}`}>
              Finish it
            </Button>
            <Button variant="plain" onClick={() => void remove()}>
              Delete the draft
            </Button>
          </>
        ) : invoice.status === "paid" ? (
          <GoingButton landing="standing" variant="soft" onClick={() => pay(false)}>
            It isn’t paid after all
          </GoingButton>
        ) : (
          <>
            <GoingButton landing="standing" onClick={() => pay(true)}>
              Mark as paid
            </GoingButton>
            {invoice.status === "late" && invoice.reminded !== dayFrom() ? (
              <GoingButton landing="standing" variant="soft" onClick={() => remind([id])}>
                Send a reminder
              </GoingButton>
            ) : null}
          </>
        )}
      </div>
    </Skeleton>
  );
}
