import { GAMES, type Game } from '../games';
import { useTexts } from '../i18n';

/** The start: one shipping container per game. */
export function Shelf() {
  const t = useTexts();
  return (
    <div class="shelf">
      <h1>{t.heading}</h1>
      <p class="intro">{t.intro}</p>
      <ul class="yard">
        {GAMES.map((game) => (
          <li key={game.id}>
            <Container game={game} />
          </li>
        ))}
      </ul>
      <p class="privacy">{t.privacy}</p>
    </div>
  );
}

function Container({ game }: { game: Game }) {
  const t = useTexts();
  return (
    <a class={`container ${game.id}`} href={`#${game.id}`}>
      <span class="container-title">{game.title}</span>
      <span class="container-needs">
        {t.youNeed}: {t.games[game.id].needs}
      </span>
      <span class="container-state">{game.app ? t.appReady : t.appSoon}</span>
    </a>
  );
}
