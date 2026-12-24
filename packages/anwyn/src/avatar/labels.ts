export interface AvatarGroupLabels {
  /** What the last cell shows. Default "+5", and "+1.2k" from a thousand. */
  count: (more: number) => string;
  /** What screen readers hear for it. Default "5 more". */
  more: (more: number) => string;
}

export const LABELS: AvatarGroupLabels = {
  count: (more) => (more < 1000 ? `+${more}` : `+${Math.floor(more / 100) / 10}k`),
  more: (more) => `${more} more`,
};
