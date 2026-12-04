"use client";

import { useEffect, useRef, useState } from "react";

type Lang = "en" | "es";
type StoryId = "garden" | "slime";
type Page = { img: string; say?: string; q?: string; title: string; text: string };

const STORIES: Record<StoryId, { name: string; tab: string; pages: Partial<Record<Lang, Page[]>> }> = {
  garden: {
    name: "TEAMWORK IN THE GARDEN",
    tab: "Teamwork in the Garden",
    pages: {
      en: [
        { img: "garden-en-1", say: "Let’s read this story together!", title: "Meet the characters", text: "Children choose a story from the library and meet the characters—here, Bonnie the bee and Harold the hummingbird." },
        { img: "garden-en-2", q: "What is the name of the bee?", title: "Check understanding", text: "After a page is read, the butterfly asks about what was just read. Bolded words like nectar and beehive are story vocabulary." },
        { img: "garden-en-3", q: "What happened when Bonnie tried to fly again after she rested?", title: "Retell the story", text: "This question asks the child to put an event from the page into their own words." },
      ],
    },
  },
  slime: {
    name: "¡SLIME!",
    tab: "¡Slime!",
    pages: {
      es: [
        { img: "slime-es-1", say: "¡Leamos juntos este cuento!", title: "Meet the characters", text: "Children choose a story and meet its characters—here, Amarilis and her first batch of slime." },
        { img: "slime-es-2", q: "¿Qué le pasa al primer slime de Amarilis?", title: "Check understanding in Spanish", text: "The question is asked in Spanish, so children can show what they understood in the language they are reading." },
      ],
    },
  },
};

const IMAGES = ["garden-en-1", "garden-en-2", "garden-en-3", "slime-es-1", "slime-es-2"];
const STEPS = ["Read the page together", "The butterfly asks a question", "The child answers out loud"];
const TOGGLE_ID = "lang-toggle";

export default function StoryReader() {
  const [story, setStory] = useState<StoryId>("garden");
  const [lang, setLang] = useState<Lang>("en");
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState(-1);
  const [speaking, setSpeaking] = useState(false);
  const [flap, setFlap] = useState(false);
  const speakingRef = useRef(false);

  const pages = STORIES[story].pages[lang];
  const page = pages ? pages[Math.min(idx, pages.length - 1)] : undefined;

  // The reader follows the page-level language switch (it also drives the Decoding screens).
  useEffect(() => {
    const el = document.getElementById(TOGGLE_ID) as HTMLInputElement | null;
    if (!el) return;
    const sync = () => { setLang(el.checked ? "es" : "en"); setIdx(0); };
    sync();
    el.addEventListener("change", sync);
    return () => el.removeEventListener("change", sync);
  }, []);

  const chooseLang = (next: Lang) => {
    const el = document.getElementById(TOGGLE_ID) as HTMLInputElement | null;
    if (el) {
      el.checked = next === "es";
      el.dispatchEvent(new Event("change", { bubbles: true }));
    } else {
      setLang(next);
      setIdx(0);
    }
  };

  const chooseStory = (next: StoryId) => { setStory(next); setIdx(0); };

  // Butterfly speaks: type the line out, then wait for the child's answer.
  useEffect(() => {
    const timeouts: number[] = [];
    const intervals: number[] = [];
    const type = (text: string, done?: () => void) => {
      setSpeaking(true);
      setTyped("");
      let i = 0;
      const iv = window.setInterval(() => {
        i += 1;
        setTyped(text.slice(0, i));
        if (i >= text.length) {
          window.clearInterval(iv);
          setSpeaking(false);
          done?.();
        }
      }, 26);
      intervals.push(iv);
    };

    setPhase(-1);
    if (!page) {
      type(lang === "es" ? "¡Muy pronto!" : "Coming soon!");
    } else if (!page.q) {
      type(page.say ?? "");
    } else {
      setTyped("");
      setPhase(0);
      timeouts.push(window.setTimeout(() => {
        setPhase(1);
        type(page.q as string, () => setPhase(2));
      }, 1400));
    }
    return () => {
      timeouts.forEach(window.clearTimeout);
      intervals.forEach(window.clearInterval);
      setSpeaking(false);
    };
  }, [story, lang, idx]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    speakingRef.current = speaking;
    if (speaking) setFlap(true);
  }, [speaking]);

  const missing = lang === "es" ? "Spanish" : "English";
  const total = pages?.length ?? 0;

  return (
    <div className="rd pf-media">
      <div className="rd-tabs">
        <div className="rd-group" role="tablist" aria-label="Choose a story">
          <span className="rd-tabs-label">Story</span>
          <div className="rd-seg">
            {(Object.keys(STORIES) as StoryId[]).map(id => (
              <button key={id} type="button" role="tab" aria-selected={story === id} className={`rd-pill${story === id ? " on" : ""}`} onClick={() => chooseStory(id)}>{STORIES[id].tab}</button>
            ))}
          </div>
        </div>
        <div className="rd-group" role="group" aria-label="Language">
          <span className="rd-tabs-label">Language</span>
          <div className="rd-seg">
            {(["en", "es"] as Lang[]).map(l => (
              <button key={l} type="button" aria-pressed={lang === l} className={`rd-pill${lang === l ? " on" : ""}`} onClick={() => chooseLang(l)}>{l === "en" ? "English" : "Español"}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="rd-book">
        <div className={`rd-ph${page ? "" : " on"}`}>
          <span className="rd-ph-tag">{lang.toUpperCase()}</span>
          <p className="rd-ph-es">{lang === "es" ? "Versión en español próximamente" : "English version coming soon"}</p>
          <p className="rd-ph-en">{lang === "es" ? "Spanish version coming soon" : "Versión en inglés próximamente"}</p>
        </div>
        {IMAGES.map(k => (
          <img key={k} className={page && page.img === k ? "on" : undefined} src={`/platform/stories/${k}.jpg`} alt="Illustrated story page" />
        ))}
      </div>

      <div className="rd-bwrap">
        <img
          className={`rd-bf${flap ? " speaking" : ""}`}
          src="/platform/butterfly.png"
          alt="The butterfly companion"
          onAnimationIteration={() => { if (!speakingRef.current) setFlap(false); }}
        />
        <div className={`bubble rd-bubble${phase === 2 ? " listening" : ""}`} aria-live="polite">
          <span className="rd-q">{typed}</span>
          <span className="mic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg></span>
        </div>
      </div>

      <aside className="rd-note">
        <p className="rd-kicker">{STORIES[story].name}</p>
        <h4 className="rd-title">{page ? page.title : "Coming soon"}</h4>
        <p className="rd-text">{page ? page.text : `This story will be available in ${missing} on the platform.`}</p>
        <p className="rd-steps-label">How each page works</p>
        <ol className="rd-steps">
          {STEPS.map((s, i) => <li key={s} className={phase >= 0 && i < phase ? "done" : i === phase ? "on" : undefined}>{s}</li>)}
        </ol>
      </aside>

      <div className="rd-controls">
        <div className="rd-dots">{Array.from({ length: total }, (_, i) => <span key={i} className={i === idx ? "on" : undefined} />)}</div>
        <button type="button" className="rd-btn rd-prev" aria-label="Previous page" disabled={!pages || idx === 0} onClick={() => setIdx(idx - 1)}>‹</button>
        <button type="button" className="rd-btn rd-next" aria-label="Next page" disabled={!pages || idx >= total - 1} onClick={() => setIdx(idx + 1)}>›</button>
      </div>
    </div>
  );
}
