#!/usr/bin/env bash
# 7-апта (GitHub Actions): build → Development тесттері → Production (ThrowTest) → таза Release + smoke → тест есебі
set -uo pipefail
cd "$(dirname "$0")/.."
ROOT=$(pwd)
mkdir -p tests/out docs
exec > >(tee tests/ci-log.txt) 2>&1

dotnet tool install --global dotnet-ef --version 8.0.11 || true
export PATH="$PATH:$HOME/.dotnet/tools"
dotnet build || exit 1

cd tests && npm init -y >/dev/null 2>&1 && npm i --no-audit --no-fund playwright@1 >/dev/null 2>&1 && npx playwright install --with-deps chromium >/dev/null 2>&1; cd "$ROOT"

# Тест үшін уақытша Admin (кездейсоқ құпиясөз, ешқайда сақталмайды)
export ADMIN_EMAIL="admin@registry.kz"
export ADMIN_PASSWORD="Reg$(openssl rand -hex 5)9X"
SECRETS=(Admin__Email="$ADMIN_EMAIL" Admin__Password="$ADMIN_PASSWORD" AdminUser__Email="$ADMIN_EMAIL" AdminUser__Password="$ADMIN_PASSWORD")
tables() { python3 -c "import sqlite3,sys;print(' '.join(r[0] for r in sqlite3.connect(sys.argv[1]).execute(\"select name from sqlite_master where type='table'\")))" "$1" 2>/dev/null; }
wait_up() { for i in $(seq 1 60); do curl -s -o /dev/null "$1" && return 0; sleep 1; done; return 1; }

echo "=== 1. Development ==="
rm -f registry.db*
env ASPNETCORE_ENVIRONMENT=Development "${SECRETS[@]}" dotnet run --no-build --no-launch-profile --urls http://localhost:5240 > tests/out/dev.log 2>&1 &
PID=$!; wait_up http://localhost:5240
(cd tests && MODE=dev APP_URL=http://localhost:5240 node w7.mjs)
kill $PID; sleep 1

echo "=== 2. Production + уақытша ThrowTest ==="
cat > Controllers/ThrowTestController.cs <<'CS'
// УАҚЫТША: тек T09 тесті үшін. ci.sh publish-тен кейін бірден өшіреді.
using Microsoft.AspNetCore.Mvc;
namespace StudentRegistry.Controllers;
public class ThrowTestController : Controller
{
    [HttpGet("/Home/ThrowTest")]
    public IActionResult Index() => throw new InvalidOperationException("T09: әдейі туғызылған қате");
}
CS
rm -rf /tmp/prod && dotnet publish -c Release -o /tmp/prod; rm -f Controllers/ThrowTestController.cs
(cd /tmp/prod && env ASPNETCORE_ENVIRONMENT=Production "${SECRETS[@]}" ConnectionStrings__RegistryDb="Data Source=/tmp/prod/app.db" ConnectionStrings__DefaultConnection="Data Source=/tmp/prod/app.db" dotnet StudentRegistry.dll --urls http://localhost:5250 > "$ROOT/tests/out/prod.log" 2>&1) &
PID=$!; wait_up http://localhost:5250
(cd tests && MODE=prod APP_URL=http://localhost:5250 node w7.mjs)
pkill -f "StudentRegistry.dll --urls http://localhost:5250"; sleep 2
DB_TABLES="$(tables /tmp/prod/app.db)" APP_LOG=tests/out/prod.log MODE=prodlog node tests/w7.mjs

echo "=== 3. Таза Release ==="
rm -rf publish /tmp/release
dotnet publish -c Release -o ./publish || exit 1
cp -r publish /tmp/release
echo "резервтік көшірме:"; [ -f /tmp/release/app.db ] && cp /tmp/release/app.db /tmp/release/app.db.bak || echo "  (алғашқы жариялау — көшірме жоқ)"
dotnet ef database update --connection "Data Source=/tmp/release/app.db" || exit 1
(cd /tmp/release && env ASPNETCORE_ENVIRONMENT=Production "${SECRETS[@]}" ConnectionStrings__RegistryDb="Data Source=/tmp/release/app.db" ConnectionStrings__DefaultConnection="Data Source=/tmp/release/app.db" dotnet StudentRegistry.dll --urls http://localhost:5260 > "$ROOT/tests/out/release.log" 2>&1) &
wait_up http://localhost:5260
(cd tests && MODE=smoke APP_URL=http://localhost:5260 node w7.mjs)
pkill -f "StudentRegistry.dll --urls http://localhost:5260"; sleep 1

{
  echo "# 7-апта: Release жинағының дәлелі"; echo
  echo "Команда: \`dotnet publish -c Release -o ./publish\` (GitHub Actions, ubuntu-latest, $(date -u '+%Y-%m-%d %H:%M') UTC)  "
  echo "Іске қосылған орын: бөлек бума \`/tmp/release\`, жаңа SQLite дерекқоры, \`ASPNETCORE_ENVIRONMENT=Production\`, құпиялар environment variable арқылы  "
  echo "Миграция: \`dotnet ef database update --connection \"Data Source=/tmp/release/app.db\"\` (қолмен)"; echo
  echo "Дерекқор кестелері: $(tables /tmp/release/app.db)"; echo
  echo '```'; ls -la publish | head -40; echo '```'; echo
  echo "Release журналы (басы):"; echo '```'; head -20 tests/out/release.log | sed 's/registry.kz/***/g'; echo '```'
} > docs/w7-publish.md

node tests/w7-report.mjs
echo "=== prod.log (соңы) ==="; tail -30 tests/out/prod.log
rm -rf publish registry.db*
