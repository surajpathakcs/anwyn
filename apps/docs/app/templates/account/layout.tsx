import type { Metadata } from "next";
import { product } from "@/account/base";
import { DemoPanel } from "@/account/demo-panel";
import { AccountProvider } from "@/account/session";

export const metadata: Metadata = { title: { default: "Sign in", template: `%s · ${product.name}` } };

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccountProvider>
      {children}
      <DemoPanel />
    </AccountProvider>
  );
}
