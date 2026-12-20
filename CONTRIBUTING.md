# Contributing

Issues and pull requests are welcome, in English or Spanish.

1. Branch from `main`: `fix/…`, `feat/…` or `docs/…`. Nothing goes straight to `main`.
2. `npm ci`, then `npm run dev` to work and `npm run check` before opening the pull request.
3. GitHub runs no checks here. Before merging we run `npm run check:docker` on our own server: lint, types, unit tests, Chromium, Firefox, a phone-sized browser and the final image.

## Where things are

| File              | What it holds                                                              |
| ----------------- | -------------------------------------------------------------------------- |
| `src/games.ts`    | What each port needs: where its files go, which release it accepts         |
| `src/i18n.ts`     | Every text, in both languages. The types make a missing one fail the build |
| `src/check.ts`    | Decides whether a copy is good. Knows nothing about the page               |
| `src/disc/`       | Reads and writes Xbox discs, and writes ZIPs                               |
| `src/save.ts`     | Saves the result, in each way browsers allow                               |
| `src/components/` | The page                                                                   |

**Adding a game** is an entry in `games.ts` and its texts in `i18n.ts`, plus a container color in `styles.css`.

## Rules that do not bend

- The player's files never leave their device. The server's Content-Security-Policy (`connect-src 'none'`) enforces it.
- No game files anywhere, tests included: they use made-up discs.
- Never load a whole disc into memory: they are up to 8 GB. Work with slices (`Blob.slice`).
