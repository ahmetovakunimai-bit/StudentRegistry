using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using StudentRegistry.Models;

namespace StudentRegistry.Data;

/// <summary>
/// SaveChanges алдында студенттің аты, тегі, мамандығының кіші әріптегі көшірмесін толтырады.
/// Себебі SQLite-та LIKE/lower() тек латын әріптерінде регистрді елемейді,
/// ал .NET-тің ToLowerInvariant() қазақ әріптерін (Ә, Қ, Ұ...) де дұрыс кішірейтеді.
/// </summary>
public class NormalizeNamesInterceptor : SaveChangesInterceptor
{
    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        Normalize(eventData.Context);
        return result;
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(DbContextEventData eventData,
        InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        Normalize(eventData.Context);
        return ValueTask.FromResult(result);
    }

    private static void Normalize(DbContext? context)
    {
        if (context is null) return;
        foreach (var e in context.ChangeTracker.Entries<Student>())
        {
            if (e.State is not (EntityState.Added or EntityState.Modified)) continue;
            var s = e.Entity;
            s.FirstNameNorm = s.FirstName.Trim().ToLowerInvariant();
            s.LastNameNorm = s.LastName.Trim().ToLowerInvariant();
            s.SpecialtyNorm = s.Specialty.Trim().ToLowerInvariant();
        }
    }
}
