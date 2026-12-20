# Port

[English](README.md)

**[port.cleyvin.dev](https://port.cleyvin.dev)** prepara tu propia copia de un juego para su port no oficial de Android.
Elige el juego, carga tu copia y guarda un archivo listo para el teléfono, con la carpeta exacta donde va.

- Funciona en el navegador, en Windows, Linux y Mac. No hay que instalar nada.
- **No se sube nada.** La página lee el disco en tu propio equipo, y su política de seguridad bloquea las vías normales de subida.
- Te dice si la copia es de otra versión, está incompleta o comprimida, y qué hacer.
- Quita lo que el juego no necesita: una imagen de Xbox 360 de 7,8 GB se queda en 4,9 GB.

| Juego                                  | Cargas                                                       | Obtienes             | Va en                  |
| -------------------------------------- | ------------------------------------------------------------ | -------------------- | ---------------------- |
| Prince of Persia: Las Arenas Olvidadas | La imagen (.iso) del disco de Xbox 360                       | `ForgottenSands.iso` | `Download`             |
| Need for Speed: Most Wanted            | La imagen (.iso) del disco de la primera Xbox, Black Edition | `MostWanted.iso`     | `MostWanted`           |
| Need for Speed: Underground 2          | La carpeta del juego instalado en una PC                     | La carpeta `nfsu2`   | Almacenamiento interno |

Aquí no hay juegos ni enlaces para descargarlos. Usa tu propia copia.

## ¿Algo no funciona?

[Abre un issue](https://github.com/iCleyvin/port-web/issues/new/choose), en español o en inglés. No adjuntes archivos del juego.

## Desarrollo

Preact, TypeScript y Vite. Necesita Node 22 o más nuevo.

```sh
npm ci
npm run dev      # http://localhost:5173
npm run check    # estilo, pruebas unitarias, compilación y navegadores
npm run check:docker    # lo mismo, vulnerabilidades conocidas y la imagen final, solo con Docker
```

Cómo está organizado el código y cómo añadir un juego: [CONTRIBUTING.md](CONTRIBUTING.md) (en inglés).
Para alojarlo: pon el token de un túnel de Cloudflare en `.env` (`TUNNEL_TOKEN=…`) y ejecuta `npm run deploy`: publica `main` solo si pasan todas las pruebas. Con `DOCKER_HOST=ssh://mi-servidor`, todo se compila y se prueba en ese servidor.

## Licencia

[GPL-3.0](LICENSE). La tipografía Barlow usa la licencia [OFL](src/fonts/OFL.txt). Sin relación con Ubisoft ni Electronic
Arts; los nombres de los juegos son marcas de sus dueños.
