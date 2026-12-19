import { useState } from 'preact/hooks';
import type { Game } from '../games';
import { useTexts } from '../i18n';
import { currentDevice, type Device } from '../platform';
import type { Shape } from './game-page';

const DEVICES: Device[] = ['windows', 'linux', 'mac', 'phone'];

interface Target {
  folder: string[];
  name: string;
  isFolder: boolean;
}

function targetOf(game: Game, shape: Shape): Target {
  if (game.source === 'disc' && shape === 'image') return { ...game.image, isFolder: false };
  return { ...game.unpacked, isFolder: true };
}

export function MoveStep({ game, shape }: { game: Game; shape: Shape }) {
  const t = useTexts();
  const [device, setDevice] = useState(currentDevice);
  const target = targetOf(game, shape);
  return (
    <>
      <fieldset class="devices">
        <legend>{t.move.with}</legend>
        {DEVICES.map((name) => (
          <label key={name}>
            <input type="radio" name="device" checked={device === name} onChange={() => setDevice(name)} />
            {t.move.devices[name]}
          </label>
        ))}
      </fieldset>
      {device === 'phone' ? <OnPhone target={target} /> : <ByCable device={device} target={target} />}
    </>
  );
}

function OnPhone({ target }: { target: Target }) {
  const t = useTexts();
  if (target.isFolder) return <p>{t.move.phoneImpossible}</p>;
  if (target.folder[0] === 'Download') return <p>{t.move.phoneDownload}</p>;
  return (
    <>
      <p>{t.move.phoneFolder}</p>
      <PhonePath target={target} />
    </>
  );
}

function ByCable({ device, target }: { device: Exclude<Device, 'phone'>; target: Target }) {
  const t = useTexts();
  return (
    <>
      <ol class="plain">
        {t.move.cable.map((line) => (
          <li key={line}>{line}</li>
        ))}
        <li>{t.move.open[device]}</li>
        <li>{target.isFolder ? t.move.copyTo.folder : t.move.copyTo.file}</li>
      </ol>
      <PhonePath target={target} />
    </>
  );
}

function PhonePath({ target }: { target: Target }) {
  const t = useTexts();
  const place = [t.move.phoneStorage, ...target.folder];
  return (
    <>
      <figure class="phone">
        <figcaption>{t.move.path}</figcaption>
        <ol>
          {place.map((name) => (
            <li key={name} class="is-folder">
              {name}
            </li>
          ))}
          <li class={`cargo ${target.isFolder ? 'is-folder' : 'is-file'}`}>{target.name}</li>
        </ol>
      </figure>
      <p class="small">{noteFor(target, t.move.notes)}</p>
    </>
  );
}

function noteFor({ folder, isFolder }: Target, notes: ReturnType<typeof useTexts>['move']['notes']): string {
  if (folder[0] === 'Android') return notes.androidData;
  if (folder[0] === 'Download') return notes.download;
  return isFolder ? notes.zip : notes.create(folder[0] ?? '');
}
