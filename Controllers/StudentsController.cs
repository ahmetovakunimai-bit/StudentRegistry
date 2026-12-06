using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentRegistry.Data;
using StudentRegistry.Models;
using StudentRegistry.Services;
using StudentRegistry.ViewModels;

namespace StudentRegistry.Controllers;

[Authorize]
public class StudentsController(RegistryDbContext context, IPhotoService photos, ILogger<StudentsController> logger) : Controller
{
    private const int PageSize = 5;

    // GET /Students?searchString=...&pageNumber=1
    public async Task<IActionResult> Index(string? searchString, int pageNumber = 1)
    {
        var query = context.Students.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(searchString))
        {
            searchString = searchString.Trim();
            var term = searchString.ToLowerInvariant();
            query = query.Where(s =>
                s.FirstNameNorm.Contains(term) ||
                s.LastNameNorm.Contains(term) ||
                s.SpecialtyNorm.Contains(term));
        }

        var totalCount = await query.CountAsync();
        var totalPages = Math.Max(1, (int)Math.Ceiling(totalCount / (double)PageSize));
        pageNumber = Math.Min(Math.Max(pageNumber, 1), totalPages);

        var students = await query
            .OrderBy(s => s.Id)                     // Skip алдында тұрақты рет
            .Skip((pageNumber - 1) * PageSize)
            .Take(PageSize)
            .ToListAsync();

        return View(new StudentIndexViewModel
        {
            Students = students,
            SearchString = searchString,
            PageNumber = pageNumber,
            TotalCount = totalCount,
            PageSize = PageSize
        });
    }

    public async Task<IActionResult> Details(int id)
    {
        var s = await context.Students.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        return s == null ? NotFound() : View(s);
    }

    [Authorize(Roles = Seed.AdminRole)]
    public IActionResult Create() => View(new StudentEditViewModel());

    [HttpPost, ValidateAntiForgeryToken, Authorize(Roles = Seed.AdminRole)]
    public async Task<IActionResult> Create(StudentEditViewModel vm)
    {
        ValidatePhoto(vm);
        if (!ModelState.IsValid) return View(vm);

        var student = new Student();
        Copy(vm, student);
        if (vm.Photo != null)
            student.ProfileImagePath = await photos.StoreAsync(vm.Photo);

        context.Students.Add(student);
        await context.SaveChangesAsync();
        return RedirectToAction(nameof(Details), new { id = student.Id });
    }

    [Authorize(Roles = Seed.AdminRole)]
    public async Task<IActionResult> Edit(int id)
    {
        var s = await context.Students.FindAsync(id);
        if (s == null) return NotFound();
        return View(new StudentEditViewModel
        {
            Id = s.Id, FirstName = s.FirstName, LastName = s.LastName, Specialty = s.Specialty,
            GroupName = s.GroupName, ExistingPhoto = s.ProfileImagePath
        });
    }

    [HttpPost, ValidateAntiForgeryToken, Authorize(Roles = Seed.AdminRole)]
    public async Task<IActionResult> Edit(int id, StudentEditViewModel vm)
    {
        var s = await context.Students.FindAsync(id);
        if (s == null) return NotFound();

        ValidatePhoto(vm);
        if (!ModelState.IsValid)
        {
            vm.ExistingPhoto = s.ProfileImagePath;
            return View(vm);
        }

        Copy(vm, s);
        // Жаңа фото таңдалмаса, бұрынғы фото өзгеріссіз қалады
        if (vm.Photo != null)
        {
            var old = s.ProfileImagePath;
            s.ProfileImagePath = await photos.StoreAsync(vm.Photo);
            photos.Delete(old);
        }
        await context.SaveChangesAsync();
        return RedirectToAction(nameof(Details), new { id });
    }

    [Authorize(Roles = Seed.AdminRole)]
    public async Task<IActionResult> Delete(int id)
    {
        var s = await context.Students.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        return s == null ? NotFound() : View(s);
    }

    [HttpPost, ActionName("Delete"), ValidateAntiForgeryToken, Authorize(Roles = Seed.AdminRole)]
    public async Task<IActionResult> DeleteConfirmed(int id)
    {
        var s = await context.Students.FindAsync(id);
        if (s != null)
        {
            context.Students.Remove(s);
            await context.SaveChangesAsync();
            photos.Delete(s.ProfileImagePath);
        }
        return RedirectToAction(nameof(Index));
    }

    private void ValidatePhoto(StudentEditViewModel vm)
    {
        if (vm.Photo == null) return;
        var error = photos.Check(vm.Photo);
        if (error == null) return;
        ModelState.AddModelError(nameof(vm.Photo), error);
        logger.LogWarning("Фото қабылданбады: {Name}, {Size} байт", vm.Photo.FileName, vm.Photo.Length);
    }

    private static void Copy(StudentEditViewModel vm, Student s)
    {
        s.FirstName = vm.FirstName.Trim();
        s.LastName = vm.LastName.Trim();
        s.Specialty = vm.Specialty.Trim();
        s.GroupName = vm.GroupName?.Trim() ?? "";
    }
}
