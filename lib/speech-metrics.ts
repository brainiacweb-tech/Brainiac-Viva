/** Pace and filler-word metrics for pitch practice, computed from the speech transcript in the browser. */
const FILLERS = ["um", "umm", "uh", "uhm", "er", "erm", "ehm", "eh", "like", "you know", "basically", "actually", "so yeah", "i mean", "kind of", "sort of"];

export function speechMetrics(transcript: string, seconds: number) {
  const text = ` ${transcript.toLowerCase().replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ")} `;
  const words = text.trim() ? text.trim().split(" ").length : 0;
  const fillerCounts: Record<string, number> = {};
  for (const f of FILLERS) {
    const n = text.split(` ${f} `).length - 1;
    if (n) fillerCounts[f] = n;
  }
  const fillers = Object.values(fillerCounts).reduce((a, b) => a + b, 0);
  const wpm = seconds > 0 ? Math.round((words / seconds) * 60) : 0;
  const pace = wpm === 0 ? "none" : wpm < 110 ? "slow" : wpm > 170 ? "fast" : "good";
  return { words, wpm, fillers, fillerCounts, pace } as const;
}
