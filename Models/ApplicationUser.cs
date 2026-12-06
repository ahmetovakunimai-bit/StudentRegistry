using Microsoft.AspNetCore.Identity;

namespace StudentRegistry.Models;

public class ApplicationUser : IdentityUser
{
    public string DisplayName { get; set; } = "";
}
