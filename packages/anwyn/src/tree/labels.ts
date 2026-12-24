type Where = (name: string, folder: string, place: number, count: number) => string;

/** The words the Tree says by itself. */
export interface TreeLabels {
  /** Inside a folder with nothing in it. Default "Empty". */
  empty: string;
  /** Said while a folder loads. Default "Loading". */
  loading: string;
  /** How to move by keys, said of each row when `onMove` is given. */
  help: string;
  /** Said when something is dragged. */
  lifted: (name: string) => string;
  /** Said after a move. */
  moved: Where;
  /** Said when a drag is called off. */
  returned: (name: string) => string;
  /** Said when a move isn't possible or wasn't taken. */
  refused: (name: string) => string;
  /** The name of the top level, in what is said. Default "the top". */
  top: string;
}

export const LABELS: TreeLabels = {
  empty: "Empty",
  loading: "Loading",
  help: "Control or Command with the arrows moves it.",
  lifted: (name) => `Lifted: ${name}`,
  moved: (name, folder, place, count) => `${name} moved to ${folder}, ${place} of ${count}`,
  returned: (name) => `Put back: ${name}`,
  refused: (name) => `${name} can't go there`,
  top: "the top",
};
