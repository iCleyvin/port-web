import { useContext, useRef, useState } from 'preact/hooks';
import { type Cargo, checkCopy, Problem, type SourceFile } from '../check';
import type { Game } from '../games';
import { formatSize, LangContext, useTexts } from '../i18n';
import { filesFromDrop, filesFromInput } from '../pick';
import { isPhone } from '../platform';
import type { Shape } from './game-page';
import { SavePanel } from './save-panel';

type State =
  { is: 'empty' } | { is: 'checking' } | { is: 'ready'; cargo: Cargo } | { is: 'rejected'; problem: Problem };

const asProblem = (error: unknown) => (error instanceof Problem ? error : new Problem('unreadable'));

/**
 * What Android may call an .iso, so that none is greyed out; archives too, to explain that they must be extracted.
 * Without a list Chrome asks for the camera first.
 */
const PHONE_TYPES = [
  '.iso',
  'application/octet-stream',
  'application/x-iso9660-image',
  'application/x-cd-image',
  'application/zip',
  'application/x-7z-compressed',
  'application/vnd.rar',
].join();

export function CopyStep({ game, onSaved }: { game: Game; onSaved: (shape: Shape) => void }) {
  const t = useTexts();
  const [state, setState] = useState<State>({ is: 'empty' });

  const load = async (chosen: Promise<SourceFile[]> | SourceFile[]) => {
    setState({ is: 'checking' });
    try {
      setState({ is: 'ready', cargo: await checkCopy(game, await chosen) });
    } catch (error) {
      setState({ is: 'rejected', problem: asProblem(error) });
    }
  };

  if (game.source === 'folder' && isPhone()) return <p>{t.copy.folderOnPhone}</p>;
  return (
    <>
      {state.is !== 'ready' && <DropZone game={game} busy={state.is === 'checking'} onFiles={load} />}
      <div aria-live="polite">
        {state.is === 'rejected' && <Rejection game={game} problem={state.problem} />}
        {state.is === 'ready' && <Manifest game={game} cargo={state.cargo} />}
      </div>
      {state.is === 'ready' && <SavePanel game={game} cargo={state.cargo} onSaved={onSaved} />}
      {state.is === 'ready' ? (
        <button class="link" type="button" onClick={() => setState({ is: 'empty' })}>
          {t.copy.another}
        </button>
      ) : (
        <details>
          <summary>{t.copy.noCopy}</summary>
          <p>{t.copy.noCopyText[game.source]}</p>
        </details>
      )}
    </>
  );
}

interface DropZoneProps {
  game: Game;
  busy: boolean;
  onFiles: (files: Promise<SourceFile[]> | SourceFile[]) => void;
}

function DropZone({ game, busy, onFiles }: DropZoneProps) {
  const t = useTexts();
  const input = useRef<HTMLInputElement | null>(null);
  const [over, setOver] = useState(false);
  const isFolder = game.source === 'folder';
  const forDisc = isPhone() ? t.copy.tapDisc : t.copy.dropDisc;
  const invitation = isFolder ? t.copy.dropFolder : forDisc;

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: dropping is an extra; the button inside does the same
    <div
      class={`drop ${over ? 'over' : ''}`}
      aria-busy={busy}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        if (event.dataTransfer && !busy) onFiles(filesFromDrop(event.dataTransfer));
      }}
    >
      <p>{busy ? t.copy.checking : invitation}</p>
      <button class="button" type="button" disabled={busy} onClick={() => input.current?.click()}>
        {isFolder ? t.copy.chooseFolder : t.copy.chooseDisc}
      </button>
      <input
        ref={(element) => {
          input.current = element;
          if (element) element.webkitdirectory = isFolder;
        }}
        type="file"
        hidden
        {...(isFolder ? {} : { accept: isPhone() ? PHONE_TYPES : '.iso' })}
        onChange={({ currentTarget }) => {
          const files = currentTarget.files ? filesFromInput(currentTarget.files) : [];
          if (files.length) onFiles(files);
          currentTarget.value = ''; // choosing the same file again must count
        }}
      />
    </div>
  );
}

function Rejection({ game, problem }: { game: Game; problem: Problem }) {
  const t = useTexts();
  const [what, fix] = t.problems[problem.code](game, problem.detail);
  return (
    <div class="rejection">
      <strong>{what}</strong>
      <p>{fix}</p>
    </div>
  );
}

function Manifest({ game, cargo }: { game: Game; cargo: Cargo }) {
  const t = useTexts();
  const lang = useContext(LangContext);
  return (
    <div class="manifest">
      <ul>
        {t.copy.passed[game.source].map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p class="small">{t.copy.size(cargo.files.length, formatSize(cargo.size, lang))}</p>
    </div>
  );
}
