export interface AvatarGroupLabels {
  /** What the last cell shows. Default "+5", "+1.2k" from a thousand and "+12k" from ten thousand. */
  count: (more: number) => string;
  /** What screen readers hear for it. Default "5 more". */
  more: (more: number) => string;
}

export const LABELS: AvatarGroupLabels = {
  count: (more) => {
    if (more < 1000) return `+${more}`;
    return `+${more < 10_000 ? Math.floor(more / 100) / 10 : Math.floor(more / 1000)}k`;
  },
  more: (more) => `${more} more`,
};
