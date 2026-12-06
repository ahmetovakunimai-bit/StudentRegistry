using System.ComponentModel.DataAnnotations;

namespace StudentRegistry.ViewModels;

public class LoginViewModel
{
    [Required(ErrorMessage = "Email жазыңыз"), EmailAddress]
    public string Email { get; set; } = "";

    [Required(ErrorMessage = "Құпиясөз жазыңыз"), DataType(DataType.Password), Display(Name = "Құпиясөз")]
    public string Password { get; set; } = "";
}

public class RegisterViewModel
{
    [Required(ErrorMessage = "Атыңызды жазыңыз"), Display(Name = "Аты-жөні")]
    public string DisplayName { get; set; } = "";

    [Required(ErrorMessage = "Email жазыңыз"), EmailAddress(ErrorMessage = "Email форматы қате")]
    public string Email { get; set; } = "";

    [Required(ErrorMessage = "Құпиясөз жазыңыз"), DataType(DataType.Password), Display(Name = "Құпиясөз")]
    public string Password { get; set; } = "";

    [DataType(DataType.Password), Compare(nameof(Password), ErrorMessage = "Құпиясөздер бірдей емес"), Display(Name = "Құпиясөзді растау")]
    public string ConfirmPassword { get; set; } = "";
}
