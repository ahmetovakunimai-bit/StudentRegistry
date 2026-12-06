# StudentRegistry

6-апта — **іздеу, пагинация және қауіпсіз фото жүктеу**; 7-апта — **тестілеу, қателерді түзету, Production баптауы, Release жинағы** (ASP.NET Core 8 MVC, Identity, EF Core, SQLite).

**Құжаттар:** [тест жоспары](docs/Test-josparы.md) · [Release дәлелі](docs/w7-publish.md) · [демо жоспары](docs/Demo-josparы.md) · [7-апта есебі](docs/Esep-7-apta.pdf) · [презентация](docs/Presentation-7-apta.pptx)

Орындаған: Ахметова Күнімай, ИСК 241

## Не істейді

- Тіркелу / кіру (ASP.NET Core Identity), рөлдер: **Admin** және **Student** (жаңа пайдаланушы — Student).
- Студенттер тізімі: бір `searchString` арқылы **аты, тегі, мамандығы** бойынша іздеу.
- Әр бетте **5** жазба, `OrderBy(Id)` → `Skip` → `Take`; `pageNumber` 1-ден кем емес, соңғы беттен аспайды; іздеу сөзі бет ауысқанда сақталады.
- Студент фотосы: тек **JPEG/PNG**, **2 МБ**-қа дейін, атауы `Guid`, дерекқорда салыстырмалы жол (`/uploads/photos/...`). Фото жоқ болса — әдепкі белгіше.
- Қосу/өзгерту/жою — тек Admin.

## Жүйелік талаптар

- .NET 8 SDK (Windows / Linux / macOS)
- `dotnet-ef` 8.0.11: `dotnet tool install --global dotnet-ef --version 8.0.11`
- SQLite — бөлек сервер керек емес
- Тесттер үшін: Node.js 20 (Playwright-ты `tests/ci.sh` өзі орнатады)
- IIS-ке жариялау үшін: IIS + .NET 8 Hosting Bundle

## Іске қосу (Development)

```bash
dotnet restore
dotnet tool install --global dotnet-ef --version 8.0.11

# Admin деректері (репозиторийге жазылмайды)
dotnet user-secrets set "AdminUser:Email" "<admin email>"
dotnet user-secrets set "AdminUser:Password" "<құпиясөз: 8+ таңба, бас әріп, сан>"

dotnet ef database update     # миграцияларды қолдану (Development-та іске қосқанда автоматты да)
dotnet run                    # http://localhost:5240
```

Бірінші іске қосуда рөлдер, Admin және 14 тестілік студент қосылады.

### Тесттік аккаунттар

- **Admin** — `Seed` арқылы, `AdminUser:Email` / `AdminUser:Password` мәндерінен (Development: user-secrets, Production: environment variables).
- **Student** — кез келген адам `/Account/Register` арқылы тіркеледі, рөл серверде автоматты беріледі.

## Миграциялар

`Migrations/` бумасында. Жаңа миграция: `dotnet ef migrations add <Атауы>`, қолдану: `dotnet ef database update`.

## Құрылымы

| Файл | Мақсаты |
|---|---|
| `Controllers/StudentsController.cs` | Іздеу, пагинация, CRUD, фото |
| `ViewModels/StudentIndexViewModel.cs` | Students, SearchString, PageNumber, TotalPages, TotalCount, HasPrevious, HasNext |
| `Services/PhotoService.cs` | Фотоны тексеру (өлшем, кеңейтім, MIME, алғашқы байттар), сақтау, өшіру |
| `Data/NormalizeNamesInterceptor.cs` | Іздеу үшін аты/тегі/мамандықтың кіші әріптегі көшірмесі |
| `Program.cs` | `/uploads` ішінен тек `.jpg/.jpeg/.png` беріледі, қалғаны 404 |

## Тестілеу

`tests/e2e.mjs` (Playwright) — 11 сценарий, нәтижесі: [`tests/results.md`](tests/results.md).

| Скриншот | Сценарий |
|---|---|
| `screenshots/t1-search.png` | Іздеу |
| `screenshots/t2-empty.png` | Бос нәтиже |
| `screenshots/t3-page1.png` | Іздеумен 1-бет |
| `screenshots/t4-page2.png` | 2-бет, сүзгі сақталған |
| `screenshots/t5-photo-ok.png` | Дұрыс фото |
| `screenshots/t6-bad-extension.png` | Қате кеңейтім (.exe) |
| `screenshots/t7-too-big.png` | 2 МБ шегі |

## Техникалық мәселе және шешімі

**Мәселе:** тестілеу кезінде «Жаңа студент» формасы «Тобы» өрісі бос болса мүлде жіберілмеді — сервердің журналында POST сұранысы жоқ, ал Playwright тесті «Сақтау» батырмасынан кейін жаңа бетті 30 секунд күтіп, тоқтап қалды. Тобы өрісі міндетті емес деп ойлағанмын: оған `[Required]` қойылмаған.
Себебі: жобада `<Nullable>enable</Nullable>` қосулы. Мұндай жағдайда MVC `string GroupName` сияқты nullable емес өрісті автоматты түрде міндетті деп санайды да, HTML-ге `data-val-required` қосады — браузердегі jQuery валидациясы форманы тоқтатады.

**Шешім:** `StudentEditViewModel.GroupName` өрісін `string?` етіп өзгерттім. Енді тобы бос болса да форма жіберіледі, ал сақтағанда бос жол жазылады. Өзгерту формасында бұл байқалмаған, себебі ол жерде тобы әрқашан толтырылған еді.

---

## 7-апта: Production, құпиялар, жариялау

### Development және Production

| | Development | Production |
|---|---|---|
| Қате беті | DeveloperExceptionPage | `/Home/Error`: қысқа хабар + RequestId; exception журналда (`ILogger`) |
| HSTS | жоқ | `UseHsts()` |
| Миграция | іске қосқанда автоматты | **қолмен**; қолданылмаған миграция болса журналға `Critical` жазылады |
| Құпиялар | user-secrets | environment variables |
| Баптаулар | `appsettings.json` | + `appsettings.Production.json` (тек журнал деңгейлері) |

Middleware реті: ExceptionHandler/HSTS → HttpsRedirection → `/uploads` сүзгісі → StaticFiles → Routing → Authentication → Authorization.

### Құпияларды беру (Production)

Репозиторийде құпия жоқ. Production-да мәндер environment variable арқылы беріледі (`:` орнына `__`):

```powershell
$env:ASPNETCORE_ENVIRONMENT = "Production"
$env:ConnectionStrings__DefaultConnection = "Data Source=<жол>\app.db"
$env:AdminUser__Email = "<admin email>"
$env:AdminUser__Password = "<құпиясөз>"
dotnet StudentRegistry.dll --urls http://localhost:5000
```

Git тарихы `git log -p` арқылы тексерілді: нақты құпиясөз, connection string құпиясы, user-secrets мәндері жоқ.

### Дерекқор және жариялау тәртібі

```powershell
dotnet publish -c Release -o ./publish                       # 1. жинақ
Copy-Item <сайт>\app.db <сайт>\app.db.bak                    # 2. резервтік көшірме
Copy-Item <сайт> <сайт>-previous -Recurse                      #    + ағымдағы нұсқа
dotnet ef database update --connection "Data Source=<сайт>\app.db"   # 3. миграция (қолмен)
#   немесе: dotnet ef migrations script --idempotent -o migrate.sql
# 4. файлдарды көшіру, қайта іске қосу, smoke test (кіру, /Students, іздеу, фото, Student → 403)
# 5. Сәтсіз болса — ROLLBACK: тоқтату → app.db.bak қайтару → <сайт>-previous қайтару → іске қосу
```

### Release жинағы және IIS

Release жинағы бөлек бумада, жаңа дерекқормен, Production ортасында іске қосылып, smoke тесттері өтті: [`docs/w7-publish.md`](docs/w7-publish.md), `screenshots/w7-publish-*.png`.

IIS тексеру ортасында (GitHub Actions, Linux) жоқ, сондықтан IIS-ке жарияланбады. IIS қадамдары:

1. .NET 8 **Hosting Bundle** орнату (ASP.NET Core Module V2), `iisreset`.
2. `publish` бумасын `C:\inetpub\StudentRegistry` ішіне көшіру (`web.config` publish кезінде жасалады).
3. Application Pool: **.NET CLR version = No Managed Code**.
4. Сайт: Physical path → осы бума, жаңа pool, порт/HTTPS.
5. Рұқсат: `IIS AppPool\StudentRegistry` → бумаға Read & Execute, `wwwroot\uploads\photos` пен дерекқор бумасына Modify.
6. Environment variables беру → резервтік көшірме → миграция → іске қосу → smoke test.

### Тестілеу

`tests/ci.sh` (GitHub Actions) үш ортада тексереді: Development (T01–T08, T11–T16), Production + уақытша `/Home/ThrowTest` (T09, T17), таза Release (T10, S-*). Нәтижесі: [`docs/Test-josparы.md`](docs/Test-josparы.md).

### Тестілеуде табылған қателер

| # | Белгісі | Қалай табылды | Себебі | Шешімі | Файл |
|---|---|---|---|---|---|
| 1 | Production-да қосымша іске қосылғанда миграцияны өзі қолданады | T17: бос дерекқормен іске қосқан соң 10 кесте пайда болды; журналда ештеңе жоқ (EF журналы Warning деңгейінде) | `Seed.InitAsync` әрқашан `MigrateAsync()` шақыратын | Миграция тек Development-та; Production-да тек тексеріп, `Critical` жазады | `Data/Seed.cs` |
| 2 | Бұрын тіркелген email-мен тіркелгенде ағылшынша, екі рет қайталанған хабар | T16: «Username '…' is already taken. Email '…' is already taken.» | Identity-дің әдепкі `IdentityErrorDescriber`; UserName = Email болғандықтан екі қате | `KazakhIdentityErrorDescriber` + бірдей хабарлар бір рет шығады | `Data/KazakhIdentityErrorDescriber.cs`, `Program.cs`, `Controllers/AccountController.cs` |
| 3 | Production қате бетінде RequestId жоқ | T09: Stack Trace жоқ, бірақ RequestId жоқ | Error әрекеті тек `View()` қайтаратын | Error бетінде RequestId; exception `ILogger` арқылы журналға | `Controllers/HomeController.cs`, `Views/Shared/Error.cshtml` |

Бірінші тест айналымының нәтижесі (түзетуге дейін, 22/19) Git тарихында: `8e554b7` commit-і.
6-аптада табылған қате: «Тобы» өрісі nullable болмағандықтан форма жіберілмейтін (`string?` арқылы түзетілді).
