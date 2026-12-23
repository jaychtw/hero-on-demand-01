# Rebuild this game's Traditional Chinese glyphs from a pinned Google Fonts snapshot.
# Requires fonttools (including the fonttools subset command) and brotli.
set -eu
cd "$(dirname "$0")/.."
base='https://raw.githubusercontent.com/google/fonts/ba5b6e57f9ba58c967fbe54dafb5eaa12fcc77c9/ofl/notosanstc'
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
curl -fsSL --retry 2 "$base/NotoSansTC%5Bwght%5D.ttf" -o "$scratch/variable.ttf"
curl -fsSL --retry 2 "$base/OFL.txt" -o assets/NotoSansTC-OFL.txt
node -e "const fs=require('fs'),texts=fs.readdirSync('src').filter(x=>x.endsWith('.js')).map(n=>fs.readFileSync('src/'+n,'utf8')).join('');process.stdout.write([...new Set(texts.match(/[\\u3000-\\u9fff\\uff01-\\uff60]/gu))].join(''))" > "$scratch/chars.txt"
fonttools varLib.instancer "$scratch/variable.ttf" wght=650 -o "$scratch/medium.ttf"
fonttools subset "$scratch/medium.ttf" --text-file="$scratch/chars.txt" --flavor=woff2 --output-file="$scratch/kalahan-tc.woff2"
{
  printf '/* Noto Sans TC subset. See NotoSansTC-OFL.txt */\n@font-face{font-family:KalahanTC;src:url(data:font/woff2;base64,'
  base64 < "$scratch/kalahan-tc.woff2" | tr -d '\n'
  printf ') format("woff2");font-style:normal;font-weight:100 900;font-display:swap}\n'
} > assets/kalahan-tc.css
