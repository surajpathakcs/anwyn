import { SiteThemeSwitch } from "@/components/site-theme";

/** The same switch as the one at the top of the page, larger. */
export function ThemeSwitchDemo() {
  return (
    <div className="mt-12 flex min-h-80 flex-col items-center justify-center gap-8 rounded-3xl bg-code p-8">
      <SiteThemeSwitch className="text-4xl" />
      <p className="text-sm text-muted">It turns the whole site. Press it twice, quickly.</p>
    </div>
  );
}
