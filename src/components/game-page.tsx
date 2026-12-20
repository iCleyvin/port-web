import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import { type Game, SITE_REPO } from '../games';
import { useTexts } from '../i18n';
import { isPhone } from '../platform';
import { CopyStep } from './copy-step';
import { MoveStep } from './move-step';

/** What the player saved: it decides which folder of the phone the next step shows. */
export type Shape = 'image' | 'unpacked';

export function GamePage({ game }: { game: Game }) {
  const t = useTexts();
  const [shape, setShape] = useState<Shape>(game.source === 'disc' ? 'image' : 'unpacked');
  return (
    <>
      <div class={`banner ${game.id}`}>
        <a href="#start">{t.chooseAnother}</a>
        <h1>{game.title}</h1>
        <p>
          {t.youNeed}: {t.games[game.id].needs}
        </p>
      </div>
      <ol class="steps">
        <Step title={t.steps.app}>
          <AppStep game={game} />
        </Step>
        <Step title={t.steps.copy}>
          <CopyStep game={game} onSaved={setShape} />
        </Step>
        <Step title={t.steps.move}>
          <MoveStep game={game} shape={shape} />
        </Step>
        <Step title={t.steps.play}>
          <ol class="plain">
            {t.games[game.id].play.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ol>
        </Step>
      </ol>
      <section class="help">
        <h2>{t.help}</h2>
        <p>{t.helpText}</p>
        <div class="choices">
          <a class="button quiet" href={game.issues}>
            {t.reportGame}
          </a>
          <a class="button quiet" href={`${SITE_REPO}/issues/new/choose`}>
            {t.reportPage}
          </a>
        </div>
      </section>
    </>
  );
}

function Step({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <li class="step">
      <h2>{title}</h2>
      <div class="step-body">{children}</div>
    </li>
  );
}

function AppStep({ game }: { game: Game }) {
  const t = useTexts();
  const { app } = game;
  return (
    <>
      {app ? (
        <>
          <a class="button" href={app.url}>
            {t.app.download(app.size)}
          </a>
          <p>
            {!isPhone() && t.app.openOnPhone} {t.app.unknown}
          </p>
          {app.author && <p class="small">{t.app.by(app.author.name)}</p>}
        </>
      ) : (
        <p>
          {t.app.soon} <a href={game.repo}>{t.app.follow}</a>
        </p>
      )}
      <p class="small">
        {t.app.requirements(game.android, game.space)} {t.games[game.id].phone}
      </p>
    </>
  );
}
