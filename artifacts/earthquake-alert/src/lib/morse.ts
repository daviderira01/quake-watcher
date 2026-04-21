export const MORSE_TABLE: Record<string, string> = {
  A: ".-",   B: "-...", C: "-.-.", D: "-..",  E: ".",    F: "..-.",
  G: "--.",  H: "....", I: "..",   J: ".---", K: "-.-",  L: ".-..",
  M: "--",   N: "-.",   O: "---",  P: ".--.", Q: "--.-", R: ".-.",
  S: "...",  T: "-",   U: "..-",  V: "...-", W: ".--",  X: "-..-",
  Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--",
  "4": "....-", "5": ".....", "6": "-....", "7": "--...",
  "8": "---..", "9": "----.",
};

const REVERSE_TABLE: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE_TABLE).map(([k, v]) => [v, k])
);

export function textToTokens(text: string): string[] {
  const tokens: string[] = [];
  const words = text.toUpperCase().split(/\s+/);
  words.forEach((word, wi) => {
    for (const ch of word) {
      const code = MORSE_TABLE[ch];
      if (code) tokens.push(code);
    }
    if (wi < words.length - 1) tokens.push("/");
  });
  return tokens;
}

export function tokensToCode(tokens: string[]): string {
  return tokens.join(" ");
}

export function tokensToText(tokens: string[]): string {
  const words: string[] = [];
  let currentWord = "";
  for (const tok of tokens) {
    if (tok === "/") {
      if (currentWord) words.push(currentWord);
      currentWord = "";
    } else {
      currentWord += REVERSE_TABLE[tok] ?? "?";
    }
  }
  if (currentWord) words.push(currentWord);
  return words.join(" ");
}

export const MORSE_CHART = [
  ...["A","B","C","D","E","F","G","H","I","J","K","L","M",
      "N","O","P","Q","R","S","T","U","V","W","X","Y","Z"].map(ch => ({ ch, code: MORSE_TABLE[ch] })),
  ...["0","1","2","3","4","5","6","7","8","9"].map(ch => ({ ch, code: MORSE_TABLE[ch] })),
];

export interface QuickMessage {
  key: string;
  label: string;
  tokens: string[];
}

export const QUICK_MESSAGES: QuickMessage[] = [
  { key: "sos",  label: "SOS",  tokens: ["...", "---", "..."] },
  { key: "help", label: "HELP", tokens: ["....", ".", ".-..", ".--."] },
  { key: "yes",  label: "YES",  tokens: ["-.--", ".", "..."] },
  { key: "no",   label: "NO",   tokens: ["-.", "---"] },
];
