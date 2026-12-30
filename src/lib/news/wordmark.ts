export const NEXTENGE = "Nextenge";

/** The name as it is drawn: "next" and "tenge" share the red letter. Any other name is plain text. */
export const wordmarkParts = (name: string): { text: string; accent?: boolean }[] =>
  name === NEXTENGE ? [{ text: "Nex" }, { text: "t", accent: true }, { text: "enge" }] : [{ text: name }];
