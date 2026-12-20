import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { expect, type Page, test } from '@playwright/test';
import { GAMES } from '../../src/games';
import { type Contents, makeDisc, SANDS, UNDERGROUND } from '../fixtures';

/** The made-up executables cannot have the real SHA-256, so the browser is told they do. */
async function acceptExecutable(page: Page, id: string) {
  const hex = GAMES.find((g) => g.id === id)?.executable.sha256 ?? '';
  await page.addInitScript((hash) => {
    const bytes = Uint8Array.from(hash.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
    crypto.subtle.digest = async () => bytes.buffer;
  }, hex);
}

/** Browsers without the save dialog download the file: the only way a test can see the result. */
const withoutSaveDialogs = (page: Page) =>
  page.addInitScript(() => {
    for (const name of ['showSaveFilePicker', 'showDirectoryPicker']) Reflect.deleteProperty(window, name);
  });

const discFile = async (contents: Contents) => ({
  name: 'disc.iso',
  mimeType: 'application/octet-stream',
  buffer: Buffer.from(await makeDisc(contents).arrayBuffer()),
});

async function writeFolder(root: string, contents: Contents) {
  for (const [path, text] of Object.entries(contents)) {
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), text);
  }
}

test('from the shelf to a file ready for the phone', async ({ page, isMobile }) => {
  await acceptExecutable(page, 'forgotten-sands');
  await withoutSaveDialogs(page);
  await page.goto('/');
  await page.getByRole('link', { name: /Forgotten Sands/ }).click();
  await page.setInputFiles('input[type=file]', await discFile(SANDS));
  await expect(page.getByText('Está completo')).toBeVisible();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Guardar ForgottenSands.iso' }).click();
  const saved = await readFile(await (await download).path());
  const expected = await makeDisc(
    Object.fromEntries(Object.entries(SANDS).filter(([path]) => !path.startsWith('$'))),
  ).arrayBuffer();
  expect(saved.equals(Buffer.from(expected))).toBe(true);
  if (isMobile) await expect(page.getByText('ya está en las descargas')).toBeVisible();
  else await expect(page.locator('.phone')).toContainText('DownloadForgottenSands.iso');
});

test('a phone is told which files to show, or Chrome asks for the camera', async ({ page, isMobile }) => {
  await page.goto('/#forgotten-sands');
  const accept = await page.locator('input[type=file]').getAttribute('accept');
  expect(accept).toMatch(isMobile ? /octet-stream/ : /^\.iso$/);
});

test('explains what is wrong with a copy, and lets you try again', async ({ page }) => {
  await page.goto('/#most-wanted');
  await page.setInputFiles('input[type=file]', {
    name: 'a.zip',
    mimeType: '',
    buffer: Buffer.from('PK\x03\x04 '),
  });
  await expect(page.getByText('Este archivo está comprimido.')).toBeVisible();
  await page.setInputFiles('input[type=file]', await discFile(SANDS));
  await expect(page.getByText('Es un disco de Xbox, pero de otro juego.')).toBeVisible();
});

test('a PC game folder is saved as a ZIP where folders cannot be written', async ({
  page,
  isMobile,
}, info) => {
  await acceptExecutable(page, 'underground-2');
  await withoutSaveDialogs(page);
  await page.goto('/#underground-2');
  if (isMobile) {
    await expect(page.getByText('Este paso necesita una computadora')).toBeVisible();
    return;
  }
  const folder = info.outputPath('Underground 2');
  await writeFolder(folder, UNDERGROUND);
  await page.setInputFiles('input[type=file]', folder);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Guardar en un ZIP' }).click();
  expect((await download).suggestedFilename()).toBe('nfsu2.zip');
});

test('the folder is written with the exact names', async ({ page, browserName, isMobile }, info) => {
  test.skip(browserName !== 'chromium' || isMobile, 'only Chromium on a computer writes folders');
  await acceptExecutable(page, 'underground-2');
  // the browser's private storage has the same folder objects as the real dialog
  await page.addInitScript(() => {
    window.showDirectoryPicker = () => navigator.storage.getDirectory();
  });
  await page.goto('/#underground-2');
  const folder = info.outputPath('Underground 2');
  await writeFolder(folder, UNDERGROUND);
  await page.setInputFiles('input[type=file]', folder);
  await page.getByRole('button', { name: 'Guardar la carpeta nfsu2' }).click();
  await expect(page.getByText('la carpeta nfsu2 está guardada')).toBeVisible();
  const car = await page.evaluate(async () => {
    let at = await navigator.storage.getDirectory();
    for (const name of ['nfsu2', 'CARS', '240SX']) at = await at.getDirectoryHandle(name);
    return (await (await at.getFileHandle('GEOMETRY.BIN')).getFile()).text();
  });
  expect(car).toBe('car');
});

test('the language can be changed and is remembered', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Which game are you taking to your phone?',
  );
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('works in a browser that blocks site data', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('denied', 'SecurityError');
      },
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Which game are you taking to your phone?',
  );
});

test('nothing is sent anywhere while a copy is loaded', async ({ page }) => {
  await acceptExecutable(page, 'forgotten-sands');
  await page.goto('/#forgotten-sands');
  await page.waitForLoadState('networkidle');
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await page.setInputFiles('input[type=file]', await discFile(SANDS));
  await expect(page.getByText('Está completo')).toBeVisible();
  expect(requests.filter((url) => !url.startsWith('blob:'))).toEqual([]);
});
