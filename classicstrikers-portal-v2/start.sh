#!/usr/bin/env bash
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node.js LTS from https://nodejs.org first."; exit 1; }
[ -d node_modules ] || npm install || exit 1
[ -n "$ADMIN_PASSWORD" ] || read -r -p "Choose a desk password: " ADMIN_PASSWORD
export ADMIN_PASSWORD
export STRIKERS_DATA_DIR="$PWD/.data"
echo "Website: http://127.0.0.1:4177   Desk: http://127.0.0.1:4177/desk   (wait for Ready)"
node scripts/backup.mjs
npm run build || exit 1
npm start
