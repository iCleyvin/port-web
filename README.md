# Port

[Español](README.es.md)

**[port.cleyvin.dev](https://port.cleyvin.dev)** gets your own copy of a game ready for its unofficial Android port.
Choose the game, load your copy, and save a file that is ready for the phone, with the exact folder it goes in.

- Works in the browser, on Windows, Linux and Mac. There is nothing to install.
- **Nothing is uploaded.** The page reads the disc on your own device, and its security policy blocks the usual ways to upload a file.
- Tells you if the copy is the wrong release, incomplete or compressed, and what to do.
- Leaves out what the game does not need: a 7.8 GB Xbox 360 image becomes 4.9 GB.

| Game                                  | You load                                       | You get              | Goes in          |
| ------------------------------------- | ---------------------------------------------- | -------------------- | ---------------- |
| Prince of Persia: The Forgotten Sands | Xbox 360 disc image (.iso)                     | `ForgottenSands.iso` | `Download`       |
| Need for Speed: Most Wanted           | Original Xbox disc image (.iso), Black Edition | `MostWanted.iso`     | `MostWanted`     |
| Need for Speed: Underground 2         | The folder of the game installed on a PC       | `nfsu2` folder       | Internal storage |

There are no games here, nor links to download them. Use your own copy.

## Something not working?

[Open an issue](https://github.com/iCleyvin/port-web/issues/new/choose), in English or Spanish. Never attach game files.

## Development

Preact, TypeScript and Vite. Needs Node 22 or newer.

```sh
npm ci
npm run dev      # http://localhost:5173
npm run check    # lint, unit tests, build and browsers
npm run check:docker    # the same, known vulnerabilities and the final image, with nothing but Docker
```

How the code is laid out and how to add a game: [CONTRIBUTING.md](CONTRIBUTING.md).
To host it: put a Cloudflare tunnel token in `.env` (`TUNNEL_TOKEN=…`) and run `npm run deploy`: it publishes `main` only if every check passes. With `DOCKER_HOST=ssh://my-server`, everything is built and tested on that server.

## License

[GPL-3.0](LICENSE). The Barlow typeface is under the [OFL](src/fonts/OFL.txt). Not affiliated with Ubisoft or Electronic
Arts; the names of the games are trademarks of their owners.
