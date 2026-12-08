# Third-party notices

## ConvertX

- Upstream: https://github.com/C4illin/ConvertX
- Version: v0.20.0 (`42224e3f1f1ad0eb6e6d2bac661a5b3f2b2a2976`)
- License: GNU Affero General Public License v3.0 — see `LICENSE`
- Source changes: `src/convertx/` and `patches/0001-adapt-to-dopame.patch`

## FFmpeg

- x86_64: 7.0.2 static build, https://johnvansickle.com/ffmpeg/
- aarch64: BtbN `ffmpeg-master-latest-linuxarm64-gpl` (libavformat 63.21.102),
  downloaded 2026-12-08 from https://github.com/BtbN/FFmpeg-Builds/releases
- License: GNU General Public License v3.0
- Shipped as `public/tools/ffmpeg-linux-{x64,arm64}.gz` (extracted at first start)
- License text: `vendor/bin/FFMPEG-GPLv3.txt`
- Source: https://ffmpeg.org/

## Pandoc

- Version: 3.14, `pandoc-3.14-linux-amd64.tar.gz` and
  `pandoc-3.14-linux-arm64.tar.gz` from
  https://github.com/jgm/pandoc/releases/tag/3.14
- License: GNU General Public License v2.0 or later
- Shipped as `public/tools/pandoc-linux-{x64,arm64}.gz` (extracted at first start)
- License text: `vendor/bin/PANDOC-GPL-2.0.txt`
- Source: https://github.com/jgm/pandoc

## JavaScript dependencies

Bundled from npm by `acdev build`; their license files are in each package's
`node_modules` entry. Direct dependencies:

- elysia (MIT), @elysiajs/html (MIT), @elysiajs/jwt (MIT)
- @kitajs/html (MIT)
- sanitize-filename (WTFPL)
- tailwindcss and @tailwindcss/cli (MIT), tailwind-scrollbar (MIT)
