"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { Board } from "anwyn/board";
import "anwyn/board.css";
import { JobDialog } from "./job-dialog";
import { useJobs, type Job } from "./use-jobs";

export function BoardDemo() {
  const { columns, setColumns, write, save, remove } = useJobs();
  const [job, setJob] = useState<Job | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-12">
      <Board
        style={{ fontSize: "0.9375rem", "--anwyn-board-column": "max(15em, (100% - 1.5em) / 3)" } as CSSProperties}
        label="Getting ready for spring"
        columns={columns}
        onColumnsChange={setColumns}
        onWrite={write}
        onOpen={(card) => {
          setJob(card);
          setOpen(true);
        }}
        keyOf={(job) => job.id}
        nameOf={(job) => job.title}
      >
        {(job) => (
          <>
            {job.photo ? (
              <Image
                src={`/samples/${job.photo}`}
                alt=""
                width={400}
                height={220}
                draggable={false}
                style={{
                  width: "100%",
                  height: "7em",
                  objectFit: "cover",
                  borderRadius: "0.25em",
                  marginBottom: "0.6em",
                }}
              />
            ) : null}
            <p style={{ margin: 0 }}>{job.title}</p>
            {job.who ? <p className="mt-1 text-[0.85em] text-muted">{job.who}</p> : null}
          </>
        )}
      </Board>
      <p className="mt-3 text-sm text-muted">Everything here lives in the page: reload it and the jobs start again.</p>
      <JobDialog job={job} open={open} onClose={() => setOpen(false)} onSave={save} onRemove={remove} />
    </div>
  );
}
