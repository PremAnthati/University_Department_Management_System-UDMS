#!/bin/bash
set -euo pipefail

cd "$(dirname "$0")"
npm --prefix frontend/main-dashboard run build
npm --prefix frontend/admin-module run build
npm --prefix frontend/student-module run build
exec node backend/server.js
