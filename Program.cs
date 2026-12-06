using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using StudentRegistry.Data;
using StudentRegistry.Models;
using StudentRegistry.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<RegistryDbContext>(o => o
    .UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection"))
    .AddInterceptors(new NormalizeNamesInterceptor()));

builder.Services.AddIdentity<ApplicationUser, IdentityRole>(o =>
    {
        o.Password.RequiredLength = 8;
        o.Password.RequireDigit = true;
        o.Password.RequireUppercase = true;
        o.Password.RequireNonAlphanumeric = false;
        o.User.RequireUniqueEmail = true;
        o.Lockout.MaxFailedAccessAttempts = 5;
    })
    .AddErrorDescriber<KazakhIdentityErrorDescriber>()   // Identity хабарлары қазақша (T16)
    .AddEntityFrameworkStores<RegistryDbContext>()
    .AddDefaultTokenProviders();

builder.Services.ConfigureApplicationCookie(o =>
{
    o.LoginPath = "/Account/Login";
    o.AccessDeniedPath = "/Account/AccessDenied";
});

builder.Services.AddControllersWithViews();
builder.Services.AddScoped<IPhotoService, PhotoService>();

var app = builder.Build();

// Қателер: Development-та толық бет (тек әзірлеушіге), Production-да қысқа хабар + RequestId,
// ал толық мәлімет журналға жазылады (HomeController.Error).
if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
}
else
{
    app.UseExceptionHandler("/Home/Error");
    app.UseHsts();
}
app.UseHttpsRedirection();

// /uploads ішінен тек суреттер беріледі: .html, .js, .exe т.б. сұралса — 404.
app.UseWhen(ctx => ctx.Request.Path.StartsWithSegments("/uploads"), branch =>
    branch.Use(async (ctx, next) =>
    {
        var ext = Path.GetExtension(ctx.Request.Path.Value);
        if (ext is null || !PhotoService.AllowedExtensions.Contains(ext))
        {
            ctx.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }
        await next();
    }));

app.UseStaticFiles();
app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllerRoute("default", "{controller=Home}/{action=Index}/{id?}");

await Seed.InitAsync(app);
app.Run();
