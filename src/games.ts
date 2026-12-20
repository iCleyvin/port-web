/** Everything the site knows about each port. Adding a game means adding an entry here and its texts in i18n.ts. */

export type GameId = 'forgotten-sands' | 'most-wanted' | 'underground-2';

/** Who made an app that is not ours, and the SHA-256 of the file we linked to: `npm run check:apps` tells if it changes. */
interface Author {
  name: string;
  sha256: string;
}

interface GameBase {
  id: GameId;
  title: string;
  platform: string;
  /** null until our build is published. */
  app: { url: string; size: string; author?: Author } | null;
  repo: string;
  issues: string;
  android: string;
  /** Free space on the phone, in GB: while installing and afterwards. */
  space: { installing: number; installed: number };
  /** The executable that tells the release, and the SHA-256 of the one the port was made from. */
  executable: { path: string; sha256: string };
}

/** The player has a disc image. */
export interface DiscGame extends GameBase {
  source: 'disc';
  /** A file only this game has, to tell "another release" from "another game". */
  landmark: RegExp;
  /** Nothing the port needs: left out of the result. */
  skip: RegExp;
  image: { name: string; folder: string[] };
  unpacked: { name: string; folder: string[] };
}

/** The player has the game's folder, installed on a PC. */
export interface FolderGame extends GameBase {
  source: 'folder';
  required: string[];
  folders: string[];
  files: string[];
  unpacked: { name: string; folder: string[] };
}

export type Game = DiscGame | FolderGame;

export const SITE_REPO = 'https://github.com/iCleyvin/port-web';

const FORK = 'https://github.com/iCleyvin/ForgottenSands';

export const GAMES: readonly Game[] = [
  {
    id: 'forgotten-sands',
    title: 'Prince of Persia: The Forgotten Sands',
    platform: 'Xbox 360',
    source: 'disc',
    app: { url: `${FORK}/releases/latest/download/ForgottenSands-Mali.apk`, size: '114 MB' },
    repo: FORK,
    issues: `${FORK}/issues/new/choose`,
    android: '11',
    space: { installing: 10, installed: 5 },
    executable: {
      path: 'default.xex',
      sha256: 'b2b1593e27b99bae4974e084fefcb069e9436d017144e6268e102e3163c806ac',
    },
    landmark: /^Data360\.forge$/i,
    skip: /^\$SystemUpdate\//i,
    image: { name: 'ForgottenSands.iso', folder: ['Download'] },
    unpacked: { name: 'game', folder: ['Android', 'data', 'dev.cleyvin.forgottensands', 'files'] },
  },
  {
    id: 'most-wanted',
    title: 'Need for Speed: Most Wanted',
    platform: 'Xbox',
    source: 'disc',
    app: {
      url: 'https://github.com/RanggaCasper/MostWanted-Android/releases/download/v1.4.0/MostWanted-1.4.0.apk',
      size: '39 MB',
      author: {
        name: 'RanggaCasper',
        sha256: '6df5220be15126c64801f8b87cdaa7868c78dc53ddbb1b630fa8ca088d5def69',
      },
    },
    repo: 'https://github.com/RanggaCasper/MostWanted-Android',
    issues: 'https://github.com/RanggaCasper/MostWanted-Android/issues',
    android: '10',
    space: { installing: 4, installed: 4 },
    executable: {
      path: 'default.xbe',
      sha256: '226ede5a0f54a711578b32e45e1b2b25b391b71eca3aa881910fa3724299a114',
    },
    landmark: /^NFS\/ZDIR\.BIN$/i,
    skip: /^(\$SystemUpdate\/|dashupdate\.xbe$)/i,
    image: { name: 'MostWanted.iso', folder: ['MostWanted'] },
    unpacked: { name: 'MostWanted', folder: [] },
  },
  {
    id: 'underground-2',
    title: 'Need for Speed: Underground 2',
    platform: 'PC',
    source: 'folder',
    app: {
      url: 'https://github.com/codepdbh/nfsu2-recompiled/releases/download/v0.14.21/NFSU2-AndroidEvolved-v0.14.21-arm64.apk',
      size: '70 MB',
      author: {
        name: 'codepdbh',
        sha256: '2186f97ddb2587e4c7d4304d0e2b32c77036c74137452bcb1d86166518ab361d',
      },
    },
    repo: 'https://github.com/codepdbh/nfsu2-recompiled',
    issues: 'https://github.com/codepdbh/nfsu2-recompiled/issues',
    android: '10',
    space: { installing: 2, installed: 2 },
    executable: {
      path: 'SPEED2.EXE',
      sha256: 'f9dd86c054878ce6276beb07c1fd61874f7a1e4bf1f241b084c65b73e24168a7',
    },
    required: ['CARS', 'FRONTEND', 'GLOBAL', 'LANGUAGES', 'TRACKS'],
    folders: [
      'CARS',
      'CREDITS',
      'FRONTEND',
      'GLOBAL',
      'LANGUAGES',
      'memcard',
      'MOVIES',
      'NIS',
      'scripts',
      'SDATA',
      'SOUND',
      'SUBTITLES',
      'TRACKS',
    ],
    files: ['00000000.016', '00000000.256', 'server.cfg', 'server.dll', 'SPEED2.EXE'],
    unpacked: { name: 'nfsu2', folder: [] },
  },
];

export const findGame = (id: string): Game | undefined => GAMES.find((game) => game.id === id);
