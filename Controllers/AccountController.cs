using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using StudentRegistry.Data;
using StudentRegistry.Models;
using StudentRegistry.ViewModels;

namespace StudentRegistry.Controllers;

[AllowAnonymous]
public class AccountController(UserManager<ApplicationUser> users, SignInManager<ApplicationUser> signIn) : Controller
{
    public IActionResult Login() => View(new LoginViewModel());

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> Login(LoginViewModel model, string? returnUrl)
    {
        if (!ModelState.IsValid) return View(model);
        var r = await signIn.PasswordSignInAsync(model.Email, model.Password, false, lockoutOnFailure: true);
        if (r.Succeeded) return LocalRedirect(Url.IsLocalUrl(returnUrl) ? returnUrl! : "/Students");
        ModelState.AddModelError("", r.IsLockedOut ? "Аккаунт уақытша құлыпталды." : "Email немесе құпиясөз қате.");
        return View(model);
    }

    public IActionResult Register() => View(new RegisterViewModel());

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> Register(RegisterViewModel model)
    {
        if (!ModelState.IsValid) return View(model);
        var user = new ApplicationUser { UserName = model.Email, Email = model.Email, DisplayName = model.DisplayName };
        var res = await users.CreateAsync(user, model.Password);
        if (res.Succeeded && (await users.AddToRoleAsync(user, Seed.StudentRole)).Succeeded)
        {
            await signIn.SignInAsync(user, false);
            return RedirectToAction("Index", "Students");
        }
        if (res.Succeeded) { await users.DeleteAsync(user); ModelState.AddModelError("", "Рөл берілмеді, қайталап көріңіз."); } // рөлсіз пайдаланушы қалмайды
        // UserName = Email болғандықтан, Identity бір себепке екі хабар береді — қайталанбасын
        foreach (var d in res.Errors.Select(e => e.Description).Distinct()) ModelState.AddModelError("", d);
        return View(model);
    }

    [HttpPost, ValidateAntiForgeryToken, Authorize]
    public async Task<IActionResult> Logout()
    {
        await signIn.SignOutAsync();
        return RedirectToAction("Index", "Home");
    }

    public IActionResult AccessDenied()
    {
        Response.StatusCode = 403;
        return View();
    }
}
