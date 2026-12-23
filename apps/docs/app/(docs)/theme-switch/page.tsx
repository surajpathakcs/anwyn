import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, h3, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { ThemeSwitchDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "theme-switch") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Theme switch">
        Night spreads over the page from the button you pressed. In the morning it goes back the way it came.
      </DocHeader>

      <ThemeSwitchDemo />

      <Blueprint slug="theme-switch">
        The browser keeps a picture of the page as it was and as it will be. The darker of the two lies on top, cut to a
        circle about the switch.
      </Blueprint>

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        The knob is the sun. As it crosses, the sky&apos;s own colour slides over it and leaves a moon, and three stars
        come out. At the same moment your page changes, everywhere at once, behind the edge of the circle.
      </p>
      <p className={p}>
        It doesn&apos;t keep your theme or decide how your site is coloured. You tell it whether the site is dark, and
        it tells you when that should change.
      </p>

      <h2 className={h2}>Install</h2>
      <Install slug="theme-switch" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { ThemeSwitch } from "anwyn/theme-switch";
import "anwyn/theme-switch.css";

<ThemeSwitch
  dark={dark}
  onDarkChange={(dark) => {
    document.documentElement.classList.toggle("dark", dark);
    setDark(dark);
  }}
/>`}</Code>

      <h3 className={h3}>With next-themes</h3>
      <Code>{`const { resolvedTheme, setTheme } = useTheme();

<ThemeSwitch
  dark={resolvedTheme === "dark"}
  onDarkChange={(dark) => setTheme(dark ? "dark" : "light")}
/>`}</Code>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "dark", type: "boolean", children: "Whether the site is dark now." },
          {
            name: "onDarkChange",
            type: "(dark: boolean) => void",
            children: "Called with what it should be instead. Change your site's theme here, at once and not later.",
          },
          { name: "label", type: "string", default: '"Dark mode"', children: "Its name for screen readers." },
        ]}
      />
      <p className={p}>
        Everything else goes to the <C>&lt;button&gt;</C>.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-theme-day", light: "#d9e2e4", children: "The sky by day." },
          { name: "--anwyn-theme-night", light: "#232b3d", children: "The sky by night." },
          { name: "--anwyn-theme-sun", light: "#e9a13b", children: "The sun." },
          { name: "--anwyn-theme-moon", light: "#f1ecdd", children: "The moon and the stars." },
          { name: "--anwyn-theme-ring", light: "currentColor", children: "The focus ring." },
          {
            name: "--anwyn-night-time",
            light: "760ms",
            children: "How long the night takes to cross the page. Set it on :root.",
          },
        ]}
      />
      <p className={p}>The switch is measured from its font size, so a text size class makes it larger or smaller.</p>

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        It&apos;s a real switch: &quot;Dark mode, switch, on&quot;. Enter and Space turn it. In high contrast mode it
        keeps an edge and its sun or moon.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>With reduced motion on, the page simply changes.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        The circle uses the browser&apos;s view transitions. Where there are none, the page simply changes. If your page
        fades its own colours when the theme changes, leave that out: the circle already does the work.
      </p>
    </DocPage>
  );
}
