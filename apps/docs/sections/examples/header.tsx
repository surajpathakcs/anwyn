import { Header } from "@/sections/header";

export default function Layout({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}
