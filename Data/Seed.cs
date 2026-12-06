using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using StudentRegistry.Models;

namespace StudentRegistry.Data;

public static class Seed
{
    public const string AdminRole = "Admin";
    public const string StudentRole = "Student";

    public static async Task InitAsync(WebApplication app)
    {
        using var scope = app.Services.CreateScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<RegistryDbContext>();
        var log = sp.GetRequiredService<ILoggerFactory>().CreateLogger("Seed");

        // Миграция тек Development-та автоматты. Production-да оны қосымша өзі ІСТЕМЕЙДІ:
        // алдымен резервтік көшірме, содан кейін dotnet ef database update (README).
        if (app.Environment.IsDevelopment())
        {
            await db.Database.MigrateAsync();
        }
        else
        {
            var pending = (await db.Database.GetPendingMigrationsAsync()).ToList();
            if (pending.Count > 0)
            {
                log.LogCritical("Дерекқорда {Count} миграция қолданылмаған: {Names}. Резервтік көшірме жасап, " +
                                "'dotnet ef database update' орындаңыз. Seed өткізіп жіберілді.", pending.Count, string.Join(", ", pending));
                return;
            }
        }

        var roles = sp.GetRequiredService<RoleManager<IdentityRole>>();
        foreach (var r in new[] { AdminRole, StudentRole })
            if (!await roles.RoleExistsAsync(r))
                await roles.CreateAsync(new IdentityRole(r));

        // Admin: деректер user-secrets / environment variables ішінен (AdminUser:Email, AdminUser:Password)
        var email = app.Configuration["AdminUser:Email"];
        var password = app.Configuration["AdminUser:Password"];
        var users = sp.GetRequiredService<UserManager<ApplicationUser>>();
        if (!string.IsNullOrEmpty(email) && !string.IsNullOrEmpty(password) && await users.FindByEmailAsync(email) is null)
        {
            var admin = new ApplicationUser { UserName = email, Email = email, DisplayName = "Әкімші" };
            var created = await users.CreateAsync(admin, password);
            if (created.Succeeded)
                await users.AddToRoleAsync(admin, AdminRole);
            else
                log.LogError("Admin құрылмады: {Errors}", string.Join("; ", created.Errors.Select(e => e.Code)));
        }

        if (await db.Students.AnyAsync()) return;

        // 14 студент → бетте 5-тен, 3 бет
        string[][] rows =
        [
            ["Әлібек", "Нұрланов", "Бағдарламалық инженерия", "БИ-23"],
            ["Жансерік", "Төлеуов", "Деректер ғылымы", "ДҒ-23"],
            ["Айгерім", "Сапарова", "Бағдарламалық инженерия", "БИ-23"],
            ["Мирас", "Қасымов", "Компьютерлік желілер", "КЖ-24"],
            ["Томирис", "Елемесова", "Деректер ғылымы", "ДҒ-24"],
            ["Ерасыл", "Байжанов", "Компьютерлік желілер", "КЖ-23"],
            ["Аяулым", "Ниязова", "Бағдарламалық инженерия", "БИ-24"],
            ["Дамир", "Шәкенов", "Деректер ғылымы", "ДҒ-23"],
            ["Балнұр", "Есенова", "Компьютерлік желілер", "КЖ-24"],
            ["Темірхан", "Әбенов", "Бағдарламалық инженерия", "БИ-23"],
            ["Асель", "Жұмабаева", "Деректер ғылымы", "ДҒ-24"],
            ["Нұрасыл", "Оспанов", "Компьютерлік желілер", "КЖ-23"],
            ["Зере", "Қалиева", "Бағдарламалық инженерия", "БИ-24"],
            ["Ислам", "Рахымов", "Деректер ғылымы", "ДҒ-23"],
        ];
        db.Students.AddRange(rows.Select(r => new Student { FirstName = r[0], LastName = r[1], Specialty = r[2], GroupName = r[3] }));
        await db.SaveChangesAsync();
    }
}
