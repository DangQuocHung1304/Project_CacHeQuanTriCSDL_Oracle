#!/usr/bin/env bash
set -euo pipefail

# 1) Install Homebrew (if missing)
if ! command -v brew >/dev/null 2>&1; then
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
fi

# 2) Install Node.js LTS
brew install node@20
brew link --overwrite --force node@20 || true

node -v
npm -v

# 3) Install project dependencies
npm install

# 4) Ensure TypeScript and Oracle driver deps exist
npm install oracledb
npm install -D @types/node

# 5) Optional: install unzip utility if needed for Oracle Instant Client packages
brew install unzip || true

echo "Done. Next: configure .env.local and Oracle Instant Client (see README.md)."
