# 7-апта: Release жинағының дәлелі

Команда: `dotnet publish -c Release -o ./publish` (GitHub Actions, ubuntu-latest, 2026-12-06 07:56 UTC)  
Іске қосылған орын: бөлек бума `/tmp/release`, жаңа SQLite дерекқоры, `ASPNETCORE_ENVIRONMENT=Production`, құпиялар environment variable арқылы  
Миграция: `dotnet ef database update --connection "Data Source=/tmp/release/app.db"` (қолмен)

Дерекқор кестелері: __EFMigrationsHistory AspNetRoles AspNetUsers Students sqlite_sequence AspNetRoleClaims AspNetUserClaims AspNetUserLogins AspNetUserRoles AspNetUserTokens

```
total 6256
drwxr-xr-x  5 runner runner    4096 Dec  6 07:56 .
drwxr-xr-x 19 runner runner    4096 Dec  6 07:56 ..
-rwxr--r--  1 runner runner   53032 Oct 21  2024 Microsoft.AspNetCore.Cryptography.Internal.dll
-rwxr--r--  1 runner runner   23840 Oct 21  2024 Microsoft.AspNetCore.Cryptography.KeyDerivation.dll
-rwxr--r--  1 runner runner  108856 Oct 21  2024 Microsoft.AspNetCore.Identity.EntityFrameworkCore.dll
-rwxr--r--  1 runner runner  173104 Oct 21  2024 Microsoft.Data.Sqlite.dll
-rwxr--r--  1 runner runner   34888 Oct 21  2024 Microsoft.EntityFrameworkCore.Abstractions.dll
-rwxr--r--  1 runner runner 1994312 Oct 21  2024 Microsoft.EntityFrameworkCore.Relational.dll
-rwxr--r--  1 runner runner  257576 Oct 21  2024 Microsoft.EntityFrameworkCore.Sqlite.dll
-rwxr--r--  1 runner runner 2534432 Oct 21  2024 Microsoft.EntityFrameworkCore.dll
-rwxr--r--  1 runner runner   45832 Sep 16  2024 Microsoft.Extensions.Caching.Memory.dll
-rwxr--r--  1 runner runner   63768 Sep 16  2024 Microsoft.Extensions.DependencyInjection.Abstractions.dll
-rwxr--r--  1 runner runner   92952 Sep 16  2024 Microsoft.Extensions.DependencyInjection.dll
-rwxr--r--  1 runner runner   79664 Sep 16  2024 Microsoft.Extensions.DependencyModel.dll
-rwxr--r--  1 runner runner  177976 Oct 21  2024 Microsoft.Extensions.Identity.Core.dll
-rwxr--r--  1 runner runner   45368 Oct 21  2024 Microsoft.Extensions.Identity.Stores.dll
-rwxr--r--  1 runner runner   65320 Sep 16  2024 Microsoft.Extensions.Logging.Abstractions.dll
-rwxr--r--  1 runner runner   50976 Sep 16  2024 Microsoft.Extensions.Logging.dll
-rwxr--r--  1 runner runner   64776 Jan 18  2024 Microsoft.Extensions.Options.dll
-rwxr--r--  1 runner runner    5120 Aug 23  2023 SQLitePCLRaw.batteries_v2.dll
-rwxr--r--  1 runner runner   50688 Aug 23  2023 SQLitePCLRaw.core.dll
-rwxr--r--  1 runner runner   35840 Aug 23  2023 SQLitePCLRaw.provider.e_sqlite3.dll
-rwxr-xr-x  1 runner runner   72504 Dec  6 07:56 StudentRegistry
-rw-r--r--  1 runner runner   22656 Dec  6 07:56 StudentRegistry.deps.json
-rw-r--r--  1 runner runner  202752 Dec  6 07:56 StudentRegistry.dll
-rw-r--r--  1 runner runner   73404 Dec  6 07:56 StudentRegistry.pdb
-rw-r--r--  1 runner runner     537 Dec  6 07:56 StudentRegistry.runtimeconfig.json
-rw-r--r--  1 runner runner    2223 Dec  6 07:56 StudentRegistry.staticwebassets.endpoints.json
-rw-r--r--  1 runner runner     266 Dec  6 07:54 appsettings.json
drwxr-xr-x 22 runner runner    4096 Dec  6 07:56 runtimes
drwxr-xr-x  3 runner runner    4096 Dec  6 07:56 tests
-rw-r--r--  1 runner runner     491 Dec  6 07:56 web.config
drwxr-xr-x  4 runner runner    4096 Dec  6 07:56 wwwroot
```

Release журналы (басы):
```
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5260
info: Microsoft.Hosting.Lifetime[0]
      Application started. Press Ctrl+C to shut down.
info: Microsoft.Hosting.Lifetime[0]
      Hosting environment: Production
info: Microsoft.Hosting.Lifetime[0]
      Content root path: /tmp/release
warn: Microsoft.AspNetCore.HttpsPolicy.HttpsRedirectionMiddleware[3]
      Failed to determine the https port for redirect.
info: StudentRegistry.Services.PhotoService[0]
      Фото сақталды: 58fac10d-f178-4ce3-8568-f05cd2656c58.png
info: Microsoft.Hosting.Lifetime[0]
      Application is shutting down...
```
