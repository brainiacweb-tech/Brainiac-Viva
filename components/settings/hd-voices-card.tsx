"use client";
import { useEffect, useState } from "react";
import { AudioLines, Download, Loader2, Play, Trash2, Wifi } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { DEFAULT_PANEL, EXTERNAL_EXAMINER, type PanelistId } from "@/lib/panel/panelists";
import { HD_MODEL, HD_VOICES, hdCast, hdEnabled, setHdCast, setHdEnabled, type HdVoiceId } from "@/lib/voice/hd-voices";
import { hdCached, loadHd, removeHd } from "@/lib/voice/kokoro-client";
import { deviceVoiceName, previewHd, stopSpeaking, unlockAudio } from "@/lib/voice/tts";
import { cn } from "@/lib/utils";

const JUDGES = [...DEFAULT_PANEL, EXTERNAL_EXAMINER];
const LINES: Record<PanelistId, string> = {
  mensah: "Good morning. Walk me through how you chose your sample size, and why it is enough.",
  owusu: "Interesting work. But tell me, so what? Who in Ghana benefits from this tomorrow?",
  asante: "Let us look at your system design. Why did you choose this architecture over the alternatives?",
  external: "I have read your chapters carefully. What is genuinely new in this work?",
};

type Phase = "off" | "downloading" | "ready" | "error";

/** Opt-in download of the open-source Kokoro voices. Stored per device, because the model lives on the device. */
export function HdVoicesCard({ compact = false }: { compact?: boolean }) {
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<Phase>("off");
  const [cached, setCached] = useState(false);
  const [pct, setPct] = useState(0);
  const [mb, setMb] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [cast, setCast] = useState<Record<PanelistId, HdVoiceId>>(hdCast());
  const [playing, setPlaying] = useState<PanelistId | null>(null);
  const [speed, setSpeed] = useState<number | null>(null);
  const [deviceNames, setDeviceNames] = useState<Partial<Record<PanelistId, string | null>>>({});

  useEffect(() => {
    setMounted(true);
    setCast(hdCast());
    void hdCached().then(setCached);
    if (hdEnabled()) start(false);
    const names = () => setDeviceNames(Object.fromEntries(JUDGES.map((j) => [j.id, deviceVoiceName(j)])));
    names();
    const t = setTimeout(names, 800); // voices load asynchronously in Chrome
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function start(firstTime: boolean) {
    if (firstTime) unlockAudio(); // we're inside the button's click
    setError(null);
    setPhase("downloading");
    loadHd((p) => {
      if (p.total) {
        setPct(Math.round((100 * p.loaded) / p.total));
        setMb(Math.round(p.loaded / 1e6));
      }
    })
      .then(() => {
        setHdEnabled(true);
        setPhase("ready");
        setCached(true);
        if (firstTime) void play("mensah");
      })
      .catch(() => {
        setPhase("error");
        setError("The voice download didn't finish. Check your connection and try again. The normal voices still work.");
      });
  }

  async function play(id: PanelistId) {
    unlockAudio();
    setPlaying(id);
    try {
      const r = await previewHd(LINES[id], cast[id]);
      setSpeed(r.ms / 1000 / Math.max(0.5, r.seconds));
    } catch {
      setError("Couldn't play that voice. Try again.");
    } finally {
      setPlaying(null);
    }
  }

  const turnOff = () => {
    stopSpeaking();
    setHdEnabled(false);
    setPhase("off");
  };
  const remove = async () => {
    turnOff();
    await removeHd();
    setCached(false);
    setPct(0);
  };

  if (!mounted) return null;
  const slow = speed !== null && speed > 1.2;

  return (
    <section className={cn(compact ? "rounded-xl border bg-card p-4" : "border-t pt-6")} aria-labelledby="hd-title">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
          <AudioLines className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="hd-title" className="font-medium">
            HD panel voices <span className="ml-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-normal text-success">Free</span>
          </h2>
          <p className="mt-1 text-small text-muted-foreground">
            Natural, human-sounding judges from Kokoro, an open-source voice model. It downloads once to this device (about {HD_MODEL.approxMb} MB) and runs here, so nothing you say or
            read is sent anywhere.
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {phase === "off" && (
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => start(true)}>
              <Download /> {cached ? "Turn on HD voices" : `Download HD voices (${HD_MODEL.approxMb} MB)`}
            </Button>
            {!cached && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Wifi className="size-3.5" aria-hidden /> Best on Wi-Fi
              </span>
            )}
            {cached && (
              <Button variant="ghost" size="sm" onClick={remove}>
                <Trash2 /> Remove download
              </Button>
            )}
          </div>
        )}

        {phase === "downloading" && (
          <div className="space-y-2" role="status" aria-live="polite">
            <div className="flex items-center gap-2 text-small">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              {pct > 0 && pct < 100 ? `Downloading voices: ${pct}% (${mb} of about ${HD_MODEL.approxMb} MB)` : "Getting the voices ready..."}
            </div>
            <Progress value={pct} aria-label="Voice download progress" />
            <p className="text-xs text-muted-foreground">You can keep using the app. If you leave, the download continues next time.</p>
          </div>
        )}

        {error && <Alert tone="error">{error}</Alert>}
        {phase === "error" && (
          <Button variant="outline" onClick={() => start(true)}>
            Try again
          </Button>
        )}

        {phase === "ready" && (
          <>
            <ul className="divide-y rounded-lg border">
              {JUDGES.map((j) => {
                const options = HD_VOICES.filter((v) => v.gender === j.voice.gender);
                return (
                  <li key={j.id} className="flex flex-wrap items-center gap-2 p-2.5">
                    <span className="min-w-28 flex-1 text-small font-medium">{j.name}</span>
                    <NativeSelect
                      value={cast[j.id]}
                      onChange={(e) => {
                        const next = { ...cast, [j.id]: e.target.value as HdVoiceId };
                        setCast(next);
                        setHdCast(next);
                      }}
                      aria-label={`Voice for ${j.name}`}
                      className="h-10 w-auto min-w-0 flex-1 sm:max-w-56"
                    >
                      {options.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label}
                        </option>
                      ))}
                    </NativeSelect>
                    <Button size="icon" variant="outline" className="size-10" aria-label={`Play ${j.name}'s voice`} disabled={playing !== null} onClick={() => play(j.id)}>
                      {playing === j.id ? <Loader2 className="animate-spin" /> : <Play />}
                    </Button>
                  </li>
                );
              })}
            </ul>
            {slow && (
              <Alert tone="info">
                This device takes a moment to voice each question, so captions will appear first and the voice follows. If it feels slow, turn HD voices off.
              </Alert>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={turnOff}>
                Turn off
              </Button>
              <Button variant="ghost" size="sm" onClick={remove}>
                <Trash2 /> Remove download
              </Button>
            </div>
          </>
        )}

        {phase !== "ready" && !compact && Object.values(deviceNames).some(Boolean) && (
          <p className="text-xs text-muted-foreground">
            Without HD voices, this browser uses: {JUDGES.map((j) => `${j.name}: ${deviceNames[j.id] ?? "default"}`).join(" · ")}.
          </p>
        )}
      </div>
    </section>
  );
}
