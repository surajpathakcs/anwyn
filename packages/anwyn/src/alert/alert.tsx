import type { ReactElement } from "react";
import { Message } from "./message";
import type { AlertProps, BannerProps } from "./types";

/** A message that stays in the page. It makes room for itself as it opens, and gives it back as it closes. */
export const Alert = (props: AlertProps): ReactElement => <Message {...props} kind="card" />;

/** The same across the page: one line, which wraps on a phone, with its close button always in reach. */
export const Banner = (props: BannerProps): ReactElement => <Message {...props} kind="banner" />;
