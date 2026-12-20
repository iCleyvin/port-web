import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import type { Cargo } from '../check';
import type { Game } from '../games';
import { formatSize, LangContext, useTexts } from '../i18n';
import { isPhone } from '../platform';
import { canSaveFolders, type SaveOptions, type SaveResult, saveFile, saveFolder, saveZip } from '../save';
import type { Shape } from './game-page';

type State =
  | { is: 'idle' }
  | { is: 'saving'; done: number; total: number }
  | { is: 'failed' }
  | { is: 'finished'; result: SaveResult; name: string; folder: boolean };

interface Way {
  label: string;
  /** What ends up on the computer. */
  name: string;
  shape: Shape;
  save: (options: SaveOptions) => Promise<SaveResult>;
}

/** The ways this browser can save this game, the easiest for the player first. */
function useWays(game: Game, cargo: Cargo): Way[] {
  const t = useTexts();
  const { name } = game.unpacked;
  const folder: Way = {
    label: t.copy.saveFolder(name),
    name,
    shape: 'unpacked',
    save: (options) => saveFolder(name, cargo.files, options),
  };
  const zip: Way = {
    label: t.copy.saveZip,
    name: `${name}.zip`,
    shape: 'unpacked',
    save: (options) => saveZip(name, cargo.files, options),
  };
  if (game.source === 'folder') return canSaveFolders() ? [folder, zip] : [zip];

  const { image } = cargo;
  const single: Way[] = image
    ? [
        {
          label: t.copy.saveFile(game.image.name),
          name: game.image.name,
          shape: 'image',
          save: (options) => saveFile(game.image.name, image, options),
        },
      ]
    : [];
  // a loose folder has to be copied by cable: no use to someone who is already on the phone
  return canSaveFolders() && !isPhone() ? [...single, folder] : single;
}

function useLeaveWarning(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [active]);
}

interface Props {
  game: Game;
  cargo: Cargo;
  onSaved: (shape: Shape) => void;
}

export function SavePanel({ game, cargo, onSaved }: Props) {
  const t = useTexts();
  const [state, setState] = useState<State>({ is: 'idle' });
  const abort = useRef<AbortController>(null);
  const [main, ...others] = useWays(game, cargo);
  useLeaveWarning(state.is === 'saving');
  useEffect(() => () => abort.current?.abort(), []);

  const run = async (way: Way) => {
    const controller = new AbortController();
    abort.current = controller;
    setState({ is: 'idle' });
    try {
      const onProgress = (done: number, total: number) => setState({ is: 'saving', done, total });
      const result = await way.save({ signal: controller.signal, onProgress });
      setState({
        is: 'finished',
        result,
        name: way.name,
        folder: way.shape === 'unpacked' && way.name === game.unpacked.name,
      });
      if (result !== 'cancelled') onSaved(way.shape);
    } catch (error) {
      console.error(error);
      setState({ is: 'failed' });
    }
  };

  if (state.is === 'saving') return <Saving {...state} onCancel={() => abort.current?.abort()} />;
  if (!main) return null;
  return (
    <div class="save">
      <button class="button" type="button" onClick={() => run(main)}>
        {main.label}
      </button>
      <Outcome state={state} size={cargo.size} />
      {others.length > 0 && (
        <details>
          <summary>{t.copy.otherWay}</summary>
          {game.source === 'disc' && <p>{t.copy.otherWayUnpacked}</p>}
          {others.map((way) => (
            <button key={way.name} class="button quiet" type="button" onClick={() => run(way)}>
              {way.label}
            </button>
          ))}
        </details>
      )}
    </div>
  );
}

function Saving({ done, total, onCancel }: { done: number; total: number; onCancel: () => void }) {
  const t = useTexts();
  const lang = useContext(LangContext);
  return (
    <div class="save">
      <label class="progress">
        {done < total ? t.copy.saving : t.copy.finishing}
        <progress value={done} max={total} />
        <span class="small">
          {formatSize(done, lang)} / {formatSize(total, lang)}
        </span>
      </label>
      <button class="button quiet" type="button" onClick={onCancel}>
        {t.copy.cancel}
      </button>
    </div>
  );
}

function Outcome({ state, size }: { state: State; size: number }) {
  const t = useTexts();
  const lang = useContext(LangContext);
  if (state.is === 'failed') {
    return (
      <p class="rejection" role="alert">
        {t.copy.saveFailed(formatSize(size, lang))}
      </p>
    );
  }
  if (state.is !== 'finished') return null;
  const messages: Record<SaveResult, string> = {
    saved: state.folder ? t.copy.savedFolder(state.name) : t.copy.saved(state.name),
    'handed-over': t.copy.handedOver(state.name),
    cancelled: t.copy.cancelled,
  };
  return (
    <p class={state.result === 'cancelled' ? 'small' : 'success'} role="status">
      {messages[state.result]}
    </p>
  );
}
