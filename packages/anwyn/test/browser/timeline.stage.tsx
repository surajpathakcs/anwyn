import type { ReactNode } from "react";
import { Timeline, type TimelineProps } from "../../dist/timeline.js";

export const Stage = (props: TimelineProps): ReactNode => <Timeline {...props} />;
