using StudentRegistry.Models;

namespace StudentRegistry.ViewModels;

public class StudentIndexViewModel
{
    public IReadOnlyList<Student> Students { get; init; } = [];
    public string? SearchString { get; init; }
    public int PageNumber { get; init; }
    public int TotalCount { get; init; }
    public int PageSize { get; init; }

    public int TotalPages => Math.Max(1, (int)Math.Ceiling(TotalCount / (double)PageSize));
    public bool HasPrevious => PageNumber > 1;
    public bool HasNext => PageNumber < TotalPages;
}
