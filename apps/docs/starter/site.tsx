"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { base as account, product } from "@/account/base";
import { Cookies, openCookies } from "@/sections/cookies";
import { Footer } from "@/sections/footer";
import { Header } from "@/sections/header";
import { Help } from "@/sections/help";
import { helpEmail, home, privacy } from "./base";
import { help, lists, menu } from "./content";
import { askHelp, joinLetter } from "./data";

/** What is around every page of the site. Everything that says "start" or "sign in" leads to the same door. */
export function Site({ children }: { children: ReactNode }) {
  return (
    <div className="w-full bg-background text-foreground">
      <Header
        name={product.name}
        home={home}
        items={menu}
        signIn={account}
        start={account}
        render={<Link href="/" />}
      />
      <main>{children}</main>
      <Footer
        name={product.name}
        lists={lists}
        onJoin={joinLetter}
        legal={
          <>
            <Link href={privacy} className="hover:text-foreground">
              Privacy
            </Link>
            <button type="button" onClick={openCookies} className="cursor-pointer hover:text-foreground">
              Cookies
            </button>
          </>
        }
      />
      <Cookies policy={privacy} />
      <Help {...help} ask={askHelp} email={helpEmail} />
    </div>
  );
}
