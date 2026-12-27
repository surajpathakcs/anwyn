"use client";

import { useEffect, useState } from "react";
import { Badge } from "anwyn/badge";
import { Button } from "anwyn/button";
import { Skeleton } from "anwyn/skeleton";
import { toast } from "anwyn/toast";
import "anwyn/badge.css";
import "anwyn/button.css";
import "anwyn/skeleton.css";
import "anwyn/toast.css";
import { api } from "./api";
import { useAccount } from "./session";
import { Failed, fromNow, SoftList } from "./settings-frame";
import type { Device } from "./types";

const isPhone = (name: string): boolean => /iphone|android|phone/i.test(name);

const DeviceIcon = ({ name }: { name: string }) => (
  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground">
    <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
      {isPhone(name) ? (
        <>
          <rect x="6" y="2.5" width="8" height="15" rx="2" />
          <path d="M9 15h2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <rect x="3.5" y="4" width="13" height="9" rx="1.5" />
          <path d="M2 16h16" strokeLinecap="round" />
        </>
      )}
    </svg>
  </span>
);

export function Devices() {
  const { ask } = useAccount();
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let current = true;
    void ask(() => api.listDevices()).then((answer) => {
      if (!current) return;
      setFailed(!answer.ok);
      if (answer.ok) setDevices(answer.data);
    });
    return () => {
      current = false;
    };
  }, [ask, round]);

  async function signOut(id: string, done: string) {
    const answer = await ask(() => api.signOutDevice({ id }));
    if (answer.ok) {
      setDevices(answer.data);
      toast.done(done);
    } else toast.failed("It's still signed in", { text: answer.message });
  }

  if (failed && !devices) return <Failed again={() => setRound((n) => n + 1)} />;
  if (!devices) {
    return (
      <Skeleton loading>
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-4 py-4">
            <DeviceIcon name="" />
            <div>
              <p>Browser on a computer</p>
              <p className="text-sm">Somewhere, some days ago</p>
            </div>
          </div>
        ))}
      </Skeleton>
    );
  }
  const others = devices.filter((device) => !device.isThis).length;

  return (
    <>
      <SoftList items={devices} idOf={({ id }) => id}>
        {(device) => (
          <>
            <DeviceIcon name={device.name} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {device.name}
                {device.isThis ? <Badge tone="good">You&apos;re here</Badge> : null}
              </p>
              <p className="text-sm text-muted-foreground">
                {device.place}
                {device.isThis ? "" : `, ${fromNow(device.seen)}`}
              </p>
            </div>
            {device.isThis ? null : (
              <Button variant="plain" onClick={() => signOut(device.id, `${device.name} is signed out`)}>
                Sign out<span className="sr-only"> {device.name}</span>
              </Button>
            )}
          </>
        )}
      </SoftList>
      {others > 1 ? (
        <Button variant="soft" className="mt-6" onClick={() => signOut("others", "Only this one is signed in now")}>
          Sign out all the others
        </Button>
      ) : null}
    </>
  );
}
