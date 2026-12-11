import { inAppBrowser } from "@/lib/in-app-browser";
import { frontMatter, titleFromFileName } from "@/lib/ai/prompts/projectDetails";
import { describe, expect, it } from "vitest";
import { suggestOwners } from "@/lib/group";
import { speechMetrics } from "@/lib/speech-metrics";
import { readPartialString, readPartialTurn } from "@/lib/panel/partial";
import { followUpStreak, nextSpeaker } from "@/lib/panel/config";
import { DEFAULT_PANEL } from "@/lib/panel/panelists";
import { sanitizeText, splitChapters } from "@/lib/docs/text";

describe("suggestOwners", () => {
  it("gives each area to someone and spreads the load", () => {
    const members = [
      { user_id: "a", full_name: "Ama", last_score: 70, last_criteria: { methodology: 90, relevance: 40, technical: 40, clarity: 60, confidence: 60, pressure: 60 } },
      { user_id: "b", full_name: "Kofi", last_score: 70, last_criteria: { methodology: 40, relevance: 40, technical: 95, clarity: 60, confidence: 60, pressure: 60 } },
    ];
    const r = suggestOwners(members);
    const counts = Object.values(r).reduce<Record<string, number>>((m, id) => ({ ...m, [id]: (m[id] ?? 0) + 1 }), {});
    expect(r["Methodology"]).toBe("a");
    expect(r["Technical/System"]).toBe("b");
    expect(Math.max(...Object.values(counts))).toBeLessThanOrEqual(3);
  });
  it("handles no members", () => expect(suggestOwners([])).toEqual({}));
});

describe("speechMetrics", () => {
  it("counts words, pace and fillers", () => {
    const m = speechMetrics("Um so my project is basically about flood alerts um in Kumasi", 6);
    expect(m.words).toBe(12);
    expect(m.wpm).toBe(120);
    expect(m.fillers).toBe(3);
    expect(m.pace).toBe("good");
  });
  it("handles silence", () => expect(speechMetrics("", 0).pace).toBe("none"));
});

describe("partial JSON reader", () => {
  it("reads a string cut off mid-stream", () => {
    expect(readPartialString('{"speaker":"mensah","question":"Why did you cho', "question")).toBe("Why did you cho");
  });
  it("decodes escapes", () => {
    expect(readPartialString('{"reaction":"He said \\"ok\\"\\nfine"}', "reaction")).toBe('He said "ok"\nfine');
  });
  it("missing fields", () => {
    expect(readPartialTurn('{"spea')).toEqual({ speaker: undefined, reaction: "", question: "" });
  });
});

describe("panel rotation", () => {
  it("rotates main questions and keeps follow-ups with the asker", () => {
    expect(nextSpeaker(DEFAULT_PANEL, [])).toBe(DEFAULT_PANEL[0]!.id);
    expect(nextSpeaker(DEFAULT_PANEL, [{ speaker: "mensah", follow_up: false }])).toBe(DEFAULT_PANEL[1]!.id);
    expect(nextSpeaker(DEFAULT_PANEL, [{ speaker: "mensah", follow_up: false }, { speaker: "mensah", follow_up: true }])).toBe(DEFAULT_PANEL[1]!.id);
  });
  it("counts follow-up streaks", () => {
    expect(followUpStreak([{ follow_up: false }, { follow_up: true }, { follow_up: true }])).toBe(2);
  });
});

describe("document text", () => {
  it("strips scripts and markup", () => {
    const t = sanitizeText('Hello <script>alert(1)</script><b>world</b> javascript:x');
    expect(t).not.toMatch(/script|<b>|javascript:/i);
    expect(t).toContain("Hello");
  });
  it("splits by chapter headings and skips the table of contents", () => {
    const text = ["Contents", "Chapter One ..... 1", "Chapter Three ..... 14", "", "CHAPTER ONE", "INTRODUCTION", "Flood text.", "CHAPTER THREE", "METHODOLOGY", "We interviewed 12 residents."].join("\n");
    const ch = splitChapters(text);
    expect(ch.map((c) => c.title)).toEqual(["CHAPTER ONE: INTRODUCTION", "CHAPTER THREE: METHODOLOGY"]);
    expect(text.slice(ch[1]!.start, ch[1]!.end)).toContain("12 residents");
  });
});

describe("inAppBrowser", () => {
  const whatsappAndroid = "Mozilla/5.0 (Linux; Android 13; SM-A135F Build/TP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 WhatsApp/2.24";
  const instagramIos = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0";
  const chromeAndroid = "Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36";
  const safariIos = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

  it("flags embedded app browsers", () => {
    expect(inAppBrowser(whatsappAndroid)).toEqual({ inApp: true, android: true });
    expect(inAppBrowser(instagramIos)).toEqual({ inApp: true, android: false });
  });
  it("leaves real browsers alone", () => {
    expect(inAppBrowser(chromeAndroid).inApp).toBe(false);
    expect(inAppBrowser(safariIos).inApp).toBe(false);
    expect(inAppBrowser(null).inApp).toBe(false);
  });
});

describe("project details helpers", () => {
  it("makes a readable title from a file name", () => {
    expect(titleFromFileName("final_thesis-v3 (1).pdf")).toBe("Final thesis v3");
    expect(titleFromFileName("KUSI_PROJECT_WORK.docx")).toBe("KUSI PROJECT WORK");
    expect(titleFromFileName("a.pdf")).toBe("My project");
  });
  it("sends the opening pages, and the abstract when it sits further in", () => {
    const short = "Title page\nAbstract\nWe built an app.";
    expect(frontMatter(short)).toBe(short);
    const long = `Title page\n${"x".repeat(30_000)}\nAbstract\nWe built an app.`;
    const out = frontMatter(long);
    expect(out.startsWith("Title page")).toBe(true);
    expect(out).toContain("Abstract\nWe built an app.");
    expect(out.length).toBeLessThan(30_000);
  });
});
