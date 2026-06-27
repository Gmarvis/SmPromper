export interface Script {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

export interface Settings {
  /** Scroll speed in px/sec (10–400). */
  speed: number;
  /** Prompter font size in px (24–160). */
  fontSize: number;
  /** Text column width as a % of the viewport (40–100). */
  width: number;
  /** Mirror left-to-right (for beam-splitter teleprompter glass). */
  mirrorH: boolean;
  /** Flip top-to-bottom (for overhead / ceiling rigs). */
  mirrorV: boolean;
  /** Show a 3-2-1 countdown before scrolling starts. */
  countdown: boolean;
}
