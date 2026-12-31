import type { Metadata } from "next";
import { product } from "@/account/base";
import { DemoPanel } from "@/account/demo-panel";
import { AccountProvider } from "@/account/session";
import { Shell } from "@/starter/shell";

export const metadata: Metadata = {
  title: { default: product.name, template: `%s · ${product.name}` },
  robots: { index: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AccountProvider>
      <Shell>{children}</Shell>
      {/* For trying what goes wrong. It goes when your server comes. */}
      <div className="contents [&>div]:right-auto! [&>div]:left-4! md:[&>div]:right-24! md:[&>div]:left-auto! md:[&>div]:bottom-6!">
        <DemoPanel />
      </div>
    </AccountProvider>
  );
}
