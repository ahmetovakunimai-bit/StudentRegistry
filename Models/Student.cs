using System.ComponentModel.DataAnnotations;

namespace StudentRegistry.Models;

public class Student
{
    public int Id { get; set; }

    [Required, StringLength(50)]
    public string FirstName { get; set; } = "";

    [Required, StringLength(50)]
    public string LastName { get; set; } = "";

    [Required, StringLength(100)]
    public string Specialty { get; set; } = "";

    [StringLength(20)]
    public string GroupName { get; set; } = "";

    // 6-апта: фотоның салыстырмалы жолы (/uploads/photos/...). Фото жоқ болса — null.
    [StringLength(260)]
    public string? ProfileImagePath { get; set; }

    // Іздеу үшін кіші әріптегі көшірмелер. Оларды пайдаланушы толтырмайды —
    // NormalizeNamesInterceptor сақтау кезінде өзі жазады.
    public string FirstNameNorm { get; set; } = "";
    public string LastNameNorm { get; set; } = "";
    public string SpecialtyNorm { get; set; } = "";
}
