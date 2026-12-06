using System.ComponentModel.DataAnnotations;

namespace StudentRegistry.ViewModels;

/// <summary>Create/Edit формасының моделі. Фото жолын пайдаланушы өзгерте алмайды — оны тек сервер қояды.</summary>
public class StudentEditViewModel
{
    public int Id { get; set; }

    [Display(Name = "Аты"), Required(ErrorMessage = "Атын енгізіңіз"), StringLength(50)]
    public string FirstName { get; set; } = "";

    [Display(Name = "Тегі"), Required(ErrorMessage = "Тегін енгізіңіз"), StringLength(50)]
    public string LastName { get; set; } = "";

    [Display(Name = "Мамандығы"), Required(ErrorMessage = "Мамандықты енгізіңіз"), StringLength(100)]
    public string Specialty { get; set; } = "";

    // string? — міндетті емес өріс. <Nullable>enable</Nullable> қосулы кезде жай string
    // MVC үшін автоматты түрде [Required] болып саналады (тестілеу кезінде табылды).
    [Display(Name = "Тобы"), StringLength(20)]
    public string? GroupName { get; set; }

    [Display(Name = "Фото")]
    public IFormFile? Photo { get; set; }

    public string? ExistingPhoto { get; set; }
}
