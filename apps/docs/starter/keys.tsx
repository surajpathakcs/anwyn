"use client";

import { Empty } from "anwyn/empty";
import { Skeleton } from "anwyn/skeleton";
import "anwyn/empty.css";
import "anwyn/skeleton.css";
import { useAccount } from "@/account/session";
import { ApiKeys, type ApiKey } from "@/sections/api-keys";
import { getKeys, makeKey, revokeKey } from "./data";
import { Failed } from "./parts";
import { isPlan, useFailed } from "./use-failed";
import { useLoad } from "./use-load";

const example: ApiKey[] = ["1", "2"].map((id) => ({
  id,
  name: "Website",
  hint: "fl_live_…4f2a",
  created: "2026-01-01T00:00:00Z",
}));

export function Keys() {
  const { ask } = useAccount();
  const say = useFailed();
  const { data, failed, again } = useLoad(getKeys);
  if (failed?.isNotAllowed) {
    return (
      <>
        <h1 className="sr-only">API keys</h1>
        <Empty
          className="my-16"
          picture={null}
          title="Keys are for owners and admins"
          text="A key can do whatever they can. Ask one of them to make it for you."
        />
      </>
    );
  }
  if (failed && !data) return <Failed again={again} />;
  return (
    <Skeleton loading={!data} label="Loading your keys">
      {/* The section brings the room around it that a page of its own would need. */}
      <div className="-mx-5 -my-10 sm:-mx-8">
        <ApiKeys
          isPage
          keys={data ?? example}
          onCreate={async (name) => {
            const answer = await ask(() => makeKey(name));
            if (!answer.ok && isPlan(answer)) say("No key was made", answer);
            return answer.ok ? answer.data : { errors: answer.errors, message: answer.message };
          }}
          onRevoke={async (id) => {
            const answer = await ask(() => revokeKey(id));
            if (!answer.ok) throw new Error(answer.message ?? "It still works");
          }}
        />
      </div>
    </Skeleton>
  );
}
