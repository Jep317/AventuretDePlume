import { useEffect, useRef, useState } from "react";
import type { Go } from "../App";
import { say } from "../audio/voice";
import { sfx } from "../audio/sfx";
import { Btn, PlumeSays, FullscreenBtn } from "../components/ui";
import {
  EarIcon,
  HomeIcon,
  MicIcon,
  MusicIcon,
  ParentIcon,
  SpeakerIcon,
  VolumeLowIcon,
} from "../components/Icons";
import {
  listen,
  micChoiceSupported,
  microphones,
  recognitionSupported,
  type Listener,
  type MicState,
} from "../audio/listen";
import { updateSettings, useSave } from "../state/store";

/** Réglages côté enfant : volume, effets sonores. Accès à l'espace parent (protégé). */
export function SettingsScreen({ go }: { go: Go }) {
  const settings = useSave((s) => s.settings);
  const [text, setText] = useState("");

  useEffect(() => {
    setText(say("settingsIntro"));
  }, []);

  return (
    <main className="screen settings-screen">
      <header className="topbar">
        <Btn label="Retour à la carte" onClick={() => go({ name: "map" })}>
          <HomeIcon size={36} />
        </Btn>
        <FullscreenBtn discreet />
      </header>
      <PlumeSays mood="smile" text={text} size={120} />

      <section className="setting-row">
        <VolumeLowIcon size={40} />
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={settings.volume}
          aria-label="Volume"
          className="big-range"
          onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
          onPointerUp={() => say("voiceTest")}
          onKeyUp={() => say("voiceTest")}
        />
        <SpeakerIcon size={44} />
      </section>

      <section className="setting-row">
        <Btn
          label={
            settings.sfx
              ? "Couper les petits bruitages"
              : "Remettre les petits bruitages"
          }
          size="lg"
          variant={settings.sfx ? "primary" : "ghost"}
          onClick={() => {
            updateSettings({ sfx: !settings.sfx });
            if (!settings.sfx) setTimeout(() => sfx("success"), 50);
          }}
        >
          <MusicIcon size={48} off={!settings.sfx} />
        </Btn>
      </section>

      <MicSettings />

      <button
        type="button"
        className="parent-access"
        aria-label="Espace parent"
        onClick={() => go({ name: "parent" })}
      >
        <ParentIcon size={30} />
        <span>Espace parent</span>
      </button>
    </main>
  );
}

/**
 * Micro (lecture à voix haute) : allumer / couper, choisir le micro, l'essayer.
 * Le texte entendu s'affiche pour l'adulte, qui voit ainsi si le micro comprend bien.
 */
function MicSettings() {
  const { micOn, micId } = useSave((s) => s.settings);
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [heard, setHeard] = useState("");
  const [state, setState] = useState<MicState>("off");
  const test = useRef<Listener | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (micChoiceSupported) void microphones().then(setMics);
    return () => {
      clearTimeout(stopTimer.current);
      test.current?.stop();
    };
  }, []);

  const refresh = async () => setMics(await microphones(true));

  const tryMic = () => {
    test.current?.stop();
    clearTimeout(stopTimer.current);
    setHeard("");
    say("micTest");
    test.current = listen((alts) => setHeard(alts[0] ?? ""), setState);
    test.current.tap();
    if (micChoiceSupported) void refresh();
    stopTimer.current = setTimeout(() => {
      test.current?.stop();
      test.current = null;
      setState("off");
    }, 12000);
  };

  if (!recognitionSupported)
    return (
      <section className="setting-row mic-settings">
        <MicIcon size={40} off />
        <p className="mic-note">
          Ce navigateur ne sait pas écouter : la lecture se fait avec le bouton
          vert. (Chrome sur Android ou ordinateur le permet.)
        </p>
      </section>
    );

  const named = mics.filter(
    (m) =>
      m.deviceId && m.deviceId !== "default" && m.deviceId !== "communications",
  );
  return (
    <section className="setting-row mic-settings">
      <Btn
        label={
          micOn
            ? "Couper le micro pour la lecture"
            : "Allumer le micro pour la lecture"
        }
        size="lg"
        variant={micOn ? "primary" : "ghost"}
        onClick={() => updateSettings({ micOn: !micOn })}
      >
        <MicIcon size={48} off={!micOn} />
      </Btn>
      {micOn && (
        <div className="mic-choice">
          {micChoiceSupported && (
            <label>
              Micro
              <select
                value={micId ?? ""}
                onFocus={() => named.every((m) => !m.label) && void refresh()}
                onChange={(e) =>
                  updateSettings({ micId: e.target.value || null })
                }
              >
                <option value="">Celui de l’appareil</option>
                {named.map((m, i) => (
                  <option key={m.deviceId} value={m.deviceId}>
                    {m.label || `Micro ${i + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Btn
            label="Essayer le micro"
            onClick={tryMic}
            variant={state === "listening" ? "accent" : "soft"}
          >
            <EarIcon size={34} />
          </Btn>
          {(state !== "off" || heard) && (
            <p className="mic-heard" aria-live="polite">
              {state === "denied"
                ? "Le micro est refusé : autorisez-le dans les réglages du navigateur (cadenas à côté de l’adresse)."
                : heard
                  ? `Entendu : « ${heard} »`
                  : state === "unsupported"
                    ? "Le micro n’est pas disponible ici."
                    : state === "listening"
                      ? "J’écoute…"
                      : "…"}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
