import { useCallback, useEffect, useMemo, useState } from "react";
import { line, say, sayParts, sayWord } from "../../audio/voice";
import { Keyboard } from "../../components/Keyboard";
import { Slots } from "../../components/Slots";
import { chars, normalize } from "../../engine/spelling";
import {
  askHelp,
  canAskHelp,
  eraseAll,
  eraseLast,
  newAttempt,
  typeChar,
  validate,
  type Feedback,
  type WordAttempt,
} from "../../engine/training";
import type { Word } from "../../engine/types";
import { getState } from "../../state/store";
import { hush, speak } from "./voix";

/**
 * Un mot dicté par un personnage, que l'enfant écrit au clavier du jeu.
 * La correction est celle de l'entraînement du jeu, sans rien y changer :
 * un encouragement, puis l'endroit de l'erreur, puis les indices du mot.
 * Rien n'est écrit dans la sauvegarde du jeu.
 */

/** Le mot tel que le jeu le connaît (ses indices, sa prononciation), sinon le mot seul. */
function wordOf(texte: string): Word {
  for (const d of getState().dictees) {
    const w = d.words.find((x) => x.text === texte);
    if (w) return w;
  }
  return { id: texte, text: texte };
}

export function Dictation({
  qui,
  nom,
  mot,
  onDone,
}: {
  qui: string;
  nom: string;
  mot: string;
  onDone: () => void;
}) {
  const word = useMemo(() => wordOf(mot), [mot]);
  const [attempt, setAttempt] = useState<WordAttempt>(newAttempt);
  const [fini, setFini] = useState(false);
  const [bulle, setBulle] = useState<string | null>(null);
  const [eclat, setEclat] = useState<"idle" | "wrong">("idle");
  const len = chars(word.text).length;

  // Le personnage dicte : « Écris : » puis le mot, comme le jeu le prononce.
  const dictate = useCallback(
    () => speak(qui, `Écris : ${word.say ?? word.text}`),
    [qui, word],
  );
  useEffect(() => {
    dictate();
    return hush;
  }, [dictate]);

  const react = (f: Feedback, a: WordAttempt) => {
    setAttempt(a);
    if (f.type === "success") {
      setFini(true);
      setBulle(say(f.line));
      return;
    }
    if (f.type !== "empty") {
      setEclat("wrong");
      window.setTimeout(() => setEclat("idle"), 500);
    }
    if (f.type === "hint") {
      setBulle(f.hint.text);
      sayParts([
        { text: line("hintIntro") },
        { pause: 200 },
        { text: f.hint.speech ?? f.hint.text },
      ]);
    } else if (f.type === "slow") {
      setBulle(line("slowListen"));
      sayWord(word, { slow: true, intro: line("slowListen") });
    } else setBulle(say(f.line));
  };

  const onValidate = () => {
    if (fini) return onDone();
    const r = validate(attempt, word);
    react(r.feedback, r.attempt);
  };
  const onHelp = () => {
    const r = askHelp(attempt, word);
    react(r.feedback, r.attempt);
  };
  const onKey = useCallback(
    (c: string) => !fini && setAttempt((a) => typeChar(a, normalize(c) || c)),
    [fini],
  );
  const onBack = useCallback(() => !fini && setAttempt(eraseLast), [fini]);
  const rien = attempt.input.length <= attempt.locked;

  return (
    <div className="av-dictee">
      <div className="av-dictee-gauche">
        <p className="av-bulle">
          <b>{nom}</b> dicte un mot.
          <button
            className="av-son"
            aria-label="Écouter le mot"
            onClick={dictate}
          >
            ♪
          </button>
        </p>
        <div className="av-etiquette">
          <Slots
            input={fini ? chars(word.text) : attempt.input}
            locked={fini ? len : attempt.locked}
            errorIndex={attempt.errorIndex}
            length={attempt.showLength || fini ? len : undefined}
            state={fini ? "ok" : eclat}
          />
        </div>
        {bulle && <p className="av-note av-conseil">{bulle}</p>}
        {fini ? (
          <button className="av-btn av-continuer" onClick={onDone}>
            Continuer
          </button>
        ) : (
          <div className="av-choix">
            <button
              className="av-btn"
              onClick={() => setAttempt(eraseLast)}
              disabled={rien}
            >
              Effacer
            </button>
            <button
              className="av-btn"
              onClick={() => setAttempt(eraseAll)}
              disabled={rien}
            >
              Tout effacer
            </button>
            {attempt.errors > 0 && (
              <button
                className="av-btn"
                onClick={onHelp}
                disabled={!canAskHelp(attempt, word)}
              >
                Aide
              </button>
            )}
            <button className="av-btn av-continuer" onClick={onValidate}>
              Valider
            </button>
          </div>
        )}
      </div>
      <Keyboard
        onKey={onKey}
        onBackspace={onBack}
        onEnter={onValidate}
        layout={getState().settings.layout}
        disabled={fini}
      />
    </div>
  );
}
