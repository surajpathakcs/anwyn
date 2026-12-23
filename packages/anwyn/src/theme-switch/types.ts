import type { ComponentPropsWithRef } from "react";

export interface ThemeSwitchProps extends Omit<ComponentPropsWithRef<"button">, "children"> {
  /** Whether the site is dark now. */
  dark: boolean;
  /** Called with what it should be instead. Change your site's theme here, at once. */
  onDarkChange: (dark: boolean) => void;
  /** Its name for screen readers. Default "Dark mode". */
  label?: string;
}
