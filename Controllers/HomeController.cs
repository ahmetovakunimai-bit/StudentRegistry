using Microsoft.AspNetCore.Mvc;

namespace StudentRegistry.Controllers;

public class HomeController : Controller
{
    public IActionResult Index() => View();
    public IActionResult Error() => View();
}
