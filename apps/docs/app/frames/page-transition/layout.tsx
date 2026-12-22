import { SampleSite } from "./sample-site";

export default function SampleSiteLayout({ children }: LayoutProps<"/frames/page-transition">) {
  return <SampleSite>{children}</SampleSite>;
}
