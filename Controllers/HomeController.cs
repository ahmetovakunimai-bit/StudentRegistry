using System.Diagnostics;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace StudentRegistry.Controllers;

public class HomeController(ILogger<HomeController> logger) : Controller
{
    public IActionResult Index() => View();

    // Production қате беті: пайдаланушыға тек қысқа хабар мен RequestId,
    // ал exception мен жол журналға жазылады (RequestId бойынша табуға болады).
    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Error()
    {
        var requestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier;
        var feature = HttpContext.Features.Get<IExceptionHandlerPathFeature>();
        if (feature != null)
            logger.LogError(feature.Error, "Өңделмеген қате: {Path}, RequestId={RequestId}", feature.Path, requestId);

        ViewData["RequestId"] = requestId;
        return View();
    }
}
