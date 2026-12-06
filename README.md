# StudentRegistry

6-апта үй тапсырмасы — **іздеу, пагинация және қауіпсіз фото жүктеу** (ASP.NET Core 8 MVC, Identity, EF Core, SQLite).

Орындаған: Ахметова Күнімай, ИСК 241

## Не істейді

- Тіркелу / кіру (ASP.NET Core Identity), рөлдер: **Admin** және **Student** (жаңа пайдаланушы — Student).
- Студенттер тізімі: бір `searchString` арқылы **аты, тегі, мамандығы** бойынша іздеу.
- Әр бетте **5** жазба, `OrderBy(Id)` → `Skip` → `Take`; `pageNumber` 1-ден кем емес, соңғы беттен аспайды; іздеу сөзі бет ауысқанда сақталады.
- Студент фотосы: тек **JPEG/PNG**, **2 МБ**-қа дейін, атауы `Guid`, дерекқорда салыстырмалы жол (`/uploads/photos/...`). Фото жоқ болса — әдепкі белгіше.
- Қосу/өзгерту/жою — тек Admin.

## Іске қосу

Қажет: .NET 8 SDK.

```bash
dotnet restore
dotnet tool install --global dotnet-ef --version 8.0.11

# Admin деректері (репозиторийге жазылмайды)
dotnet user-secrets set "Admin:Email" "admin@example.kz"
dotnet user-secrets set "Admin:Password" "<құпиясөз, мыс. Qwerty123>"

dotnet ef database update     # миграцияларды қолдану
dotnet run                    # http://localhost:5240
```

Бірінші іске қосуда рөлдер, Admin және 14 тестілік студент қосылады.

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
