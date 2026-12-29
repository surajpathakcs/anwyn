import { Allowed, Cookies } from "@/sections/cookies";

export default function Layout({ children }: { children?: React.ReactNode }) {
  return (
    <>
      {children}
      {/* Nothing in here loads until the visitor has said yes. */}
      <Allowed to="analytics">
        <script async src="https://example.com/your-analytics.js" />
      </Allowed>
      <Cookies />
    </>
  );
}
