/**
 * Reads fields out of a JSON object that is still streaming in, so the question can appear as it is
 * "spoken". Handles escaped characters and a string cut off mid-way.
 */
export function readPartialString(json: string, field: string): string | undefined {
  const key = `"${field}"`;
  const at = json.indexOf(key);
  if (at < 0) return undefined;
  let i = json.indexOf(":", at + key.length);
  if (i < 0) return undefined;
  i++;
  while (i < json.length && /\s/.test(json[i]!)) i++;
  if (json[i] !== '"') return undefined;
  i++;
  let out = "";
  while (i < json.length) {
    const ch = json[i]!;
    if (ch === '"') return out;
    if (ch === "\\") {
      const next = json[i + 1];
      if (next === undefined) return out; // escape cut off mid-stream
      if (next === "u") {
        const hex = json.slice(i + 2, i + 6);
        if (hex.length < 4) return out;
        out += String.fromCharCode(parseInt(hex, 16));
        i += 6;
        continue;
      }
      out += next === "n" ? "\n" : next === "t" ? "\t" : next === "r" ? "" : next;
      i += 2;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

export function readPartialTurn(json: string) {
  return {
    speaker: readPartialString(json, "speaker"),
    reaction: readPartialString(json, "reaction") ?? "",
    question: readPartialString(json, "question") ?? "",
  };
}
