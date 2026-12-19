import { useEffect, useState } from 'preact/hooks';
import { GamePage } from './components/game-page';
import { Shelf } from './components/shelf';
import { findGame, SITE_REPO } from './games';
import { initialLang, type Lang, LangContext, rememberLang, TEXTS } from './i18n';

const gameInAddress = () => findGame(location.hash.slice(1));

/** The chosen game lives in the address (#most-wanted), so a README can link straight to it. */
function useGame() {
  const [game, setGame] = useState(gameInAddress);
  useEffect(() => {
    const update = () => {
      setGame(gameInAddress());
      scrollTo(0, 0);
    };
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return game;
}

export function App() {
  const [lang, setLang] = useState(initialLang);
  const game = useGame();
  const t = TEXTS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = game ? `${game.title} – Port` : t.title;
  }, [lang, game, t]);

  const choose = (next: Lang) => {
    rememberLang(next);
    setLang(next);
  };

  return (
    <LangContext.Provider value={lang}>
      <header class="top">
        <a class="brand" href="#start">
          Port
        </a>
        <fieldset class="langs">
          <legend class="unseen">{t.language}</legend>
          {(['es', 'en'] as const).map((code) => (
            <button
              key={code}
              type="button"
              lang={code}
              aria-pressed={lang === code}
              onClick={() => choose(code)}
            >
              {code === 'es' ? 'Español' : 'English'}
            </button>
          ))}
        </fieldset>
      </header>
      <main>{game ? <GamePage key={game.id} game={game} /> : <Shelf />}</main>
      <footer class="bottom">
        <p>
          {t.about} <a href={SITE_REPO}>{t.source}</a>
        </p>
        <p>{t.legal}</p>
      </footer>
    </LangContext.Provider>
  );
}
