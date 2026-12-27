"use client";

import { useState, type FormEvent } from "react";
import { Button } from "anwyn/button";
import "anwyn/button.css";
import { Dialog } from "anwyn/dialog";
import "anwyn/dialog.css";
import { TextArea } from "anwyn/fields";
import "anwyn/fields.css";
import { Input } from "anwyn/input";
import "anwyn/input.css";
import type { Job } from "./use-jobs";

interface JobDialogProps {
  /** The card that was opened last: kept while the dialog leaves. */
  job: Job | null;
  open: boolean;
  onClose: () => void;
  onSave: (job: Job) => void;
  onRemove: (id: string) => void;
}

function JobForm({ job, onClose, onSave, onRemove }: Omit<JobDialogProps, "open" | "job"> & { job: Job }) {
  const [draft, setDraft] = useState(job);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ ...draft, title: draft.title.trim() || job.title });
    onClose();
  };
  return (
    <form className="grid gap-4" onSubmit={submit}>
      <Input label="Job" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
      <TextArea label="Notes" value={draft.note ?? ""} onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
      <Input
        label="Who does it"
        value={draft.who ?? ""}
        onChange={(e) => setDraft({ ...draft, who: e.target.value })}
      />
      <div className="mt-2 flex justify-between gap-3">
        <Button
          type="button"
          variant="plain"
          onClick={() => {
            onRemove(job.id);
            onClose();
          }}
        >
          Remove
        </Button>
        <Button type="submit">Save</Button>
      </div>
    </form>
  );
}

export function JobDialog({ job, open, ...rest }: JobDialogProps) {
  return (
    <Dialog open={open} onClose={rest.onClose} title="A job">
      {job ? <JobForm key={job.id} job={job} {...rest} /> : null}
    </Dialog>
  );
}
