#!/usr/bin/env bash
# GitHub Actions: build → миграция → іске қосу → Playwright тесттері → скриншоттар
set -uo pipefail
cd "$(dirname "$0")/.."
exec > >(tee tests/ci-log.txt) 2>&1

dotnet tool install --global dotnet-ef --version 8.0.11 || true
export PATH="$PATH:$HOME/.dotnet/tools"

dotnet build || exit 1
if ! ls Migrations/*_AddStudentProfileImage.cs >/dev/null 2>&1; then
  dotnet ef migrations add AddStudentProfileImage || exit 1
  dotnet build || exit 1
fi

export ADMIN_EMAIL="admin@registry.kz"
export ADMIN_PASSWORD="Reg$(openssl rand -hex 5)9X"
export Admin__Email="$ADMIN_EMAIL" Admin__Password="$ADMIN_PASSWORD"
export ASPNETCORE_ENVIRONMENT=Development
dotnet run --no-build --no-launch-profile --urls http://localhost:5240 > tests/app.log 2>&1 &
PID=$!
for i in $(seq 1 60); do curl -sf -o /dev/null http://localhost:5240 && break; sleep 1; done

cd tests
npm init -y >/dev/null 2>&1
npm i --no-audit --no-fund playwright@1 >/dev/null 2>&1
npx playwright install --with-deps chromium >/dev/null 2>&1
APP_URL=http://localhost:5240 node e2e.mjs
cd ..
kill $PID 2>/dev/null
tail -n 30 tests/app.log; rm -f tests/app.log
