#!/usr/bin/env bash
# Local Netlify dev for Playwright. AI_MODE defaults to mock; it is set here
# so this process can never call the AI Gateway.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="${HOME}/.nvm/versions/node/v24.23.0/bin:${PATH}"
export AI_MODE=mock
export PLAYWRIGHT_TEST=1
npx netlify database migrations apply
exec npx netlify dev --port 8888 --offline
