import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { ProblemCode } from './check';
import type { Game, GameId } from './games';

export type Lang = 'es' | 'en';

interface GameTexts {
  /** What the player must own, in one line. */
  needs: string;
  /** Inside the app, after the copy is on the phone. Each item is one step. */
  play: string[];
  phone: string;
}

interface Texts {
  title: string;
  description: string;
  language: string;
  heading: string;
  intro: string;
  privacy: string;
  chooseAnother: string;
  youNeed: string;
  appReady: string;
  appSoon: string;
  steps: { app: string; copy: string; move: string; play: string };
  app: {
    download: (size: string) => string;
    by: (author: string) => string;
    openOnPhone: string;
    unknown: string;
    soon: string;
    follow: string;
    requirements: (android: string, space: Game['space']) => string;
  };
  copy: {
    dropDisc: string;
    dropFolder: string;
    tapDisc: string;
    chooseDisc: string;
    chooseFolder: string;
    folderOnPhone: string;
    checking: string;
    another: string;
    passed: { disc: string[]; folder: string[] };
    size: (files: number, size: string) => string;
    saveFile: (name: string) => string;
    saveFolder: (name: string) => string;
    saveZip: string;
    otherWay: string;
    otherWayUnpacked: string;
    saving: string;
    finishing: string;
    cancel: string;
    saved: (name: string) => string;
    savedFolder: (name: string) => string;
    handedOver: (name: string) => string;
    cancelled: string;
    saveFailed: (size: string) => string;
    noCopy: string;
    noCopyText: { disc: string; folder: string };
  };
  problems: Record<ProblemCode, (game: Game, detail: string) => [what: string, fix: string]>;
  move: {
    with: string;
    devices: { windows: string; linux: string; mac: string; phone: string };
    cable: string[];
    open: { windows: string; linux: string; mac: string };
    copyTo: { file: string; folder: string };
    phoneDownload: string;
    phoneFolder: string;
    phoneImpossible: string;
    path: string;
    phoneStorage: string;
    notes: { download: string; create: (name: string) => string; androidData: string; zip: string };
  };
  help: string;
  helpText: string;
  reportGame: string;
  reportPage: string;
  about: string;
  legal: string;
  source: string;
  games: Record<GameId, GameTexts>;
}

const es: Texts = {
  title: 'Port: lleva tu juego al teléfono',
  description:
    'Carga tu propia copia del juego y saca el archivo listo para tu Android, con la carpeta exacta donde va. Nada se sube a internet.',
  language: 'Idioma',
  heading: '¿Qué juego llevas al teléfono?',
  intro: 'Elige el juego, carga tu copia y te damos el archivo listo, con la carpeta exacta donde va.',
  privacy: 'Tu copia no se sube a internet: todo ocurre en este equipo.',
  chooseAnother: 'Elegir otro juego',
  youNeed: 'Necesitas',
  appReady: 'App disponible',
  appSoon: 'App muy pronto',
  steps: {
    app: 'Instala la app',
    copy: 'Carga tu copia del juego',
    move: 'Pásalo al teléfono',
    play: 'Abre la app y juega',
  },
  app: {
    download: (size) => `Descargar la app (${size})`,
    by: (author) => `Hecha por ${author}. Nuestra versión para móviles modestos aún no está publicada.`,
    openOnPhone: 'Abre esta página en el teléfono y descárgala desde ahí.',
    unknown:
      'Android avisará de que no viene de Play Store: toca Ajustes, activa «Permitir de esta fuente» y vuelve atrás.',
    soon: 'La app todavía no está publicada. Puedes ir preparando los archivos del juego.',
    follow: 'Seguir el proyecto en GitHub',
    requirements: (android, space) =>
      `Pide Android ${android} o más nuevo y ${space.installed} GB libres` +
      (space.installing > space.installed ? ` (${space.installing} GB mientras se instala).` : '.'),
  },
  copy: {
    dropDisc: 'Arrastra aquí la imagen de tu disco, el archivo .iso',
    dropFolder: 'Arrastra aquí la carpeta donde tienes instalado el juego',
    tapDisc: 'Busca en el teléfono la imagen de tu disco, el archivo .iso',
    chooseDisc: 'Elegir el archivo',
    chooseFolder: 'Elegir la carpeta',
    folderOnPhone: 'Este paso necesita una computadora: ahí es donde está la carpeta del juego instalado.',
    checking: 'Comprobando tu copia…',
    another: 'Cargar otra copia',
    passed: {
      disc: ['Es el disco correcto', 'Es la versión que usa la app', 'Está completo'],
      folder: ['Es la carpeta correcta', 'Es la versión que usa la app', 'No falta ninguna carpeta'],
    },
    size: (files, size) => `${files} archivos, ${size}`,
    saveFile: (name) => `Guardar ${name}`,
    saveFolder: (name) => `Guardar la carpeta ${name}`,
    saveZip: 'Guardar en un ZIP',
    otherWay: 'Otra forma de guardarlo',
    otherWayUnpacked:
      'Guarda los archivos sueltos en una carpeta, en vez de en uno solo. Hay que copiarla con cable a su sitio exacto.',
    saving: 'Guardando. No cierres esta página.',
    finishing:
      'Ya casi: el navegador está repasando el archivo. Puede tardar unos minutos; no cierres esta página.',
    cancel: 'Cancelar',
    saved: (name) => `Listo: ${name} está guardado.`,
    savedFolder: (name) => `Listo: la carpeta ${name} está guardada.`,
    handedOver: (name) =>
      `El navegador está descargando ${name}. Espera a que termine antes de cerrar esta página.`,
    cancelled: 'No se guardó nada completo. Puedes intentarlo otra vez.',
    saveFailed: (size) =>
      `No se pudo guardar. Comprueba que hay ${size} libres. Si es una memoria USB en FAT32, elige otro sitio: no admite archivos de más de 4 GB.`,
    noCopy: 'No tengo este archivo',
    noCopyText: {
      disc: 'Se saca de tu propio disco, con una consola que pueda leerlo o con un lector de DVD compatible. No damos juegos ni enlaces para descargarlos.',
      folder:
        'Instala el juego en una computadora con tu propio disco y su última actualización oficial. La carpeta es la que contiene SPEED2.EXE. No damos juegos ni enlaces para descargarlos.',
    },
  },
  problems: {
    compressed: () => [
      'Este archivo está comprimido.',
      'Descomprímelo y carga el archivo .iso que lleva dentro.',
    ],
    'other-console': (g) => [
      `Es un disco, pero no de ${g.platform}.`,
      `Este port solo funciona con la versión de ${g.platform}.`,
    ],
    'not-a-disc': (g) => [
      `Esto no es un disco de ${g.platform}.`,
      'Busca el archivo que termina en .iso; suele pesar varios GB.',
    ],
    'other-game': (g) => ['Es un disco de Xbox, pero de otro juego.', `Aquí hace falta ${g.title}.`],
    'other-release': (g) => [
      `Es ${g.title}, pero otra versión del juego.`,
      'La app solo funciona con la versión exacta con la que se hizo. Si crees que debería servir, cuéntanoslo.',
    ],
    truncated: () => [
      'Tu copia está incompleta: le falta el final.',
      'Vuelve a copiarla o a sacarla del disco.',
    ],
    damaged: () => ['Tu copia está dañada: no se pueden leer sus carpetas.', 'Vuelve a sacarla del disco.'],
    'no-executable': (g) => [
      `En esta carpeta no está ${g.executable.path}.`,
      'Elige la carpeta donde se instaló el juego, no la del disco de instalación.',
    ],
    'missing-folders': (_g, detail) => [
      `A la carpeta le falta: ${detail}.`,
      'Reinstala el juego y vuelve a cargarla.',
    ],
    repeated: (_g, detail) => [
      `Hay dos archivos con el mismo nombre: ${detail}.`,
      'Solo cambian las mayúsculas, y en el teléfono serían el mismo. Deja el del juego original.',
    ],
    unreadable: () => [
      'El navegador no pudo leer el archivo.',
      'Comprueba que sigue en su sitio y vuelve a elegirlo.',
    ],
  },
  move: {
    with: '¿Desde dónde lo copias?',
    devices: { windows: 'Windows', linux: 'Linux', mac: 'Mac', phone: 'Ya estoy en el teléfono' },
    cable: [
      'Conecta el teléfono con su cable y desbloquéalo.',
      'En el teléfono, baja la barra de avisos, toca el aviso de USB y elige «Transferir archivos».',
    ],
    open: {
      windows: 'En Windows, abre «Este equipo» y entra en tu teléfono.',
      linux: 'En Linux, abre el administrador de archivos: tu teléfono sale en la barra lateral.',
      mac: 'En Mac hace falta un programa para ver el teléfono. OpenMTP es gratis y sirve.',
    },
    copyTo: {
      file: 'Copia el archivo dentro de esta carpeta:',
      folder: 'Copia la carpeta entera aquí dentro:',
    },
    phoneDownload:
      'El archivo que guardaste en el paso 2 ya está en las descargas del teléfono. No hay que moverlo.',
    phoneFolder:
      'El archivo que guardaste en el paso 2 está en Descargas. Con la app Archivos, muévelo a esta carpeta:',
    phoneImpossible: 'Este juego se prepara en una computadora. Abre esta página allí y vuelve a este paso.',
    path: 'Ruta en el teléfono',
    phoneStorage: 'Almacenamiento interno',
    notes: {
      download: 'En algunos teléfonos la carpeta Download se llama Descargas.',
      create: (name) => `Si la carpeta ${name} no existe, créala con ese mismo nombre.`,
      androidData:
        'Abre la app una vez antes de copiar, para que cree su carpeta. Si tu teléfono no deja entrar en Android/data, guarda el archivo único: va en Download y sirve siempre.',
      zip: 'Si lo guardaste en un ZIP, descomprímelo antes y copia la carpeta que lleva dentro.',
    },
  },
  help: '¿Algo no funciona?',
  helpText: 'Cuéntanos qué teléfono tienes y qué pasó. Con eso arreglamos el siguiente.',
  reportGame: 'Problema con el juego',
  reportPage: 'Problema con esta página',
  about: 'Hecho por fans, gratis.',
  legal:
    'No tiene relación con Ubisoft ni con Electronic Arts. Los nombres de los juegos son marcas de sus dueños. Aquí no hay archivos de ningún juego: usa tu propia copia.',
  source: 'Código de esta página',
  games: {
    'forgotten-sands': {
      needs: 'La imagen .iso de tu disco de Xbox 360',
      play: [
        'Abre Forgotten Sands Mali y toca «Elegir el archivo».',
        'En Download, elige ForgottenSands.iso. Se instala una sola vez y tarda unos minutos.',
        'Al terminar, toca «Jugar». Ya puedes borrar ForgottenSands.iso del teléfono.',
      ],
      phone:
        'Probada en un Tecno Pova 5 de 8 GB de memoria. Necesita un procesador de 64 bits de 2018 o más nuevo.',
    },
    'most-wanted': {
      needs: 'La imagen .iso de tu disco de la primera Xbox (edición Black Edition)',
      play: [
        'Abre Most Wanted y permite el acceso a los archivos cuando lo pida.',
        'El juego arranca solo en cuanto encuentra MostWanted.iso. No lo borres: se juega desde él.',
      ],
      phone: 'Necesita 4 GB de memoria.',
    },
    'underground-2': {
      needs: 'La carpeta del juego instalado en una PC',
      play: [
        'Abre NFSU2 y permite el acceso a los archivos cuando lo pida.',
        'Elige el idioma y toca «Jugar». No borres la carpeta nfsu2: se juega desde ella.',
      ],
      phone: 'Para teléfonos de 64 bits.',
    },
  },
};

const en: Texts = {
  title: 'Port: take your game to your phone',
  description:
    'Load your own copy of the game and get the file your Android phone needs, with the exact folder it goes in. Nothing is uploaded.',
  language: 'Language',
  heading: 'Which game are you taking to your phone?',
  intro: 'Choose the game, load your copy, and get the file ready to go, with the exact folder it goes in.',
  privacy: 'Your copy is never uploaded: everything happens on this device.',
  chooseAnother: 'Choose another game',
  youNeed: 'You need',
  appReady: 'App available',
  appSoon: 'App coming soon',
  steps: {
    app: 'Install the app',
    copy: 'Load your copy of the game',
    move: 'Move it to your phone',
    play: 'Open the app and play',
  },
  app: {
    download: (size) => `Download the app (${size})`,
    by: (author) => `Made by ${author}. Our version for budget phones is not published yet.`,
    openOnPhone: 'Open this page on your phone and download it there.',
    unknown:
      'Android will warn that it is not from the Play Store: tap Settings, turn on “Allow from this source” and go back.',
    soon: 'The app is not published yet. You can get the game files ready in the meantime.',
    follow: 'Follow it on GitHub',
    requirements: (android, space) =>
      `It needs Android ${android} or newer and ${space.installed} GB of free space` +
      (space.installing > space.installed ? ` (${space.installing} GB while installing).` : '.'),
  },
  copy: {
    dropDisc: 'Drop your disc image here, the .iso file',
    dropFolder: 'Drop the folder where the game is installed here',
    tapDisc: 'Find your disc image on the phone, the .iso file',
    chooseDisc: 'Choose the file',
    chooseFolder: 'Choose the folder',
    folderOnPhone: 'This step needs a computer: that is where the installed game’s folder is.',
    checking: 'Checking your copy…',
    another: 'Load another copy',
    passed: {
      disc: ['It is the right disc', 'It is the release the app uses', 'It is complete'],
      folder: ['It is the right folder', 'It is the release the app uses', 'No folder is missing'],
    },
    size: (files, size) => `${files} files, ${size}`,
    saveFile: (name) => `Save ${name}`,
    saveFolder: (name) => `Save the ${name} folder`,
    saveZip: 'Save as a ZIP',
    otherWay: 'Another way to save it',
    otherWayUnpacked:
      'Saves the files loose in a folder instead of in a single file. You have to copy it by cable to its exact place.',
    saving: 'Saving. Keep this page open.',
    finishing:
      'Almost there: your browser is checking the file. It can take a few minutes; keep this page open.',
    cancel: 'Cancel',
    saved: (name) => `Done: ${name} is saved.`,
    savedFolder: (name) => `Done: the ${name} folder is saved.`,
    handedOver: (name) =>
      `Your browser is downloading ${name}. Wait for it to finish before closing this page.`,
    cancelled: 'Nothing was saved completely. You can try again.',
    saveFailed: (size) =>
      `It could not be saved. Check that there is ${size} free. If it is a FAT32 USB drive, choose another place: it cannot hold files over 4 GB.`,
    noCopy: 'I do not have this file',
    noCopyText: {
      disc: 'It is made from your own disc, with a console that can read it or a compatible DVD drive. We do not give out games or links to download them.',
      folder:
        'Install the game on a computer from your own disc, with its last official update. The folder is the one with SPEED2.EXE in it. We do not give out games or links to download them.',
    },
  },
  problems: {
    compressed: () => ['This file is compressed.', 'Extract it and load the .iso file inside.'],
    'other-console': (g) => [
      `It is a disc, but not for ${g.platform}.`,
      `This port only works with the ${g.platform} version.`,
    ],
    'not-a-disc': (g) => [
      `This is not a disc for ${g.platform}.`,
      'Look for the file that ends in .iso; it is usually several GB.',
    ],
    'other-game': (g) => ['It is an Xbox disc, but of another game.', `This one needs ${g.title}.`],
    'other-release': (g) => [
      `It is ${g.title}, but another release of the game.`,
      'The app only works with the exact release it was made from. If you think yours should work, tell us.',
    ],
    truncated: () => [
      'Your copy is incomplete: the end is missing.',
      'Copy it again, or make it again from the disc.',
    ],
    damaged: () => ['Your copy is damaged: its folders cannot be read.', 'Make it again from the disc.'],
    'no-executable': (g) => [
      `${g.executable.path} is not in this folder.`,
      'Choose the folder where the game was installed, not the one on the setup disc.',
    ],
    'missing-folders': (_g, detail) => [
      `The folder is missing: ${detail}.`,
      'Reinstall the game and load it again.',
    ],
    repeated: (_g, detail) => [
      `Two files have the same name: ${detail}.`,
      'Only upper and lower case differ, and on the phone they would be the same one. Keep the one from the original game.',
    ],
    unreadable: () => [
      'The browser could not read the file.',
      'Check that it is still in its place and choose it again.',
    ],
  },
  move: {
    with: 'Where are you copying from?',
    devices: { windows: 'Windows', linux: 'Linux', mac: 'Mac', phone: 'I am on the phone' },
    cable: [
      'Connect the phone with its cable and unlock it.',
      'On the phone, pull down the notifications, tap the USB one and choose “File transfer”.',
    ],
    open: {
      windows: 'On Windows, open “This PC” and go into your phone.',
      linux: 'On Linux, open the file manager: your phone shows up in the side bar.',
      mac: 'A Mac needs a program to see the phone. OpenMTP is free and works.',
    },
    copyTo: { file: 'Copy the file into this folder:', folder: 'Copy the whole folder in here:' },
    phoneDownload:
      'The file you saved in step 2 is already in the phone’s downloads. There is no need to move it.',
    phoneFolder: 'The file you saved in step 2 is in Downloads. With the Files app, move it to this folder:',
    phoneImpossible: 'This game is prepared on a computer. Open this page there and come back to this step.',
    path: 'Place on the phone',
    phoneStorage: 'Internal storage',
    notes: {
      download: 'On some phones the Download folder is called Downloads.',
      create: (name) => `If there is no ${name} folder, create one with that exact name.`,
      androidData:
        'Open the app once before copying, so it creates its folder. If your phone does not let you into Android/data, save the single file instead: it goes in Download and always works.',
      zip: 'If you saved a ZIP, extract it first and copy the folder inside.',
    },
  },
  help: 'Something not working?',
  helpText: 'Tell us which phone you have and what happened. That is how we fix the next one.',
  reportGame: 'Problem with the game',
  reportPage: 'Problem with this page',
  about: 'Made by fans, free of charge.',
  legal:
    'Not affiliated with Ubisoft or Electronic Arts. The names of the games are trademarks of their owners. There are no game files here: use your own copy.',
  source: 'Source code of this page',
  games: {
    'forgotten-sands': {
      needs: 'The .iso image of your Xbox 360 disc',
      play: [
        'Open Forgotten Sands Mali and tap “Choose the file”.',
        'In Download, choose ForgottenSands.iso. It is set up once and takes a few minutes.',
        'When it is done, tap “Play”. You can now delete ForgottenSands.iso from the phone.',
      ],
      phone: 'Tested on a Tecno Pova 5 with 8 GB of memory. It needs a 64-bit processor from 2018 or newer.',
    },
    'most-wanted': {
      needs: 'The .iso image of your disc for the first Xbox (Black Edition)',
      play: [
        'Open Most Wanted and allow access to files when it asks.',
        'The game starts by itself as soon as it finds MostWanted.iso. Do not delete it: the game runs from it.',
      ],
      phone: 'It needs 4 GB of memory.',
    },
    'underground-2': {
      needs: 'The folder of the game installed on a PC',
      play: [
        'Open NFSU2 and allow access to files when it asks.',
        'Choose the language and tap “Jugar” (Play). Do not delete the nfsu2 folder: the game runs from it.',
      ],
      phone: 'For 64-bit phones.',
    },
  },
};

export const TEXTS: Record<Lang, Texts> = { es, en };

const STORED = 'lang';

/** A browser that blocks site data throws at the mere mention of localStorage: the page works without it. */
function storedLang(): string | null {
  try {
    return localStorage.getItem(STORED);
  } catch {
    return null;
  }
}

export function initialLang(): Lang {
  const stored = storedLang();
  if (stored === 'es' || stored === 'en') return stored;
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}

export function rememberLang(lang: Lang): void {
  try {
    localStorage.setItem(STORED, lang);
  } catch {
    // not remembered: the choice lasts until the page is closed
  }
}

export const LangContext = createContext<Lang>('en');
export const useTexts = () => TEXTS[useContext(LangContext)];

export function formatSize(bytes: number, lang: Lang): string {
  const inGigabytes = bytes >= 1e9;
  const value = bytes / (inGigabytes ? 1e9 : 1e6);
  const text = value.toLocaleString(lang, { maximumFractionDigits: inGigabytes ? 1 : 0 });
  return `${text} ${inGigabytes ? 'GB' : 'MB'}`;
}
