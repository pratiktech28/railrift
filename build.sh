#!/bin/sh
set -eu
mkdir -p dist
cp index.html style.css cover.webp city.webp icon.svg sunset-loop.mp3 dist/
cp node_modules/@fontsource/barlow/files/barlow-latin-800-normal.woff2 dist/ui.woff2
cp node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-italic.woff2 dist/speed.woff2
cat node_modules/@fontsource/barlow/LICENSE node_modules/@fontsource/barlow-condensed/LICENSE node_modules/three/LICENSE > dist/licenses.txt
./node_modules/.bin/esbuild main.js --bundle --target=es2020 --minify --outfile=dist/game.js
node pack.cjs
