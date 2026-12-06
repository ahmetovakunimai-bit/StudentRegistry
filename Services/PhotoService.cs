namespace StudentRegistry.Services;

public interface IPhotoService
{
    /// <summary>Файлды тексереді. Қате болса — қазақша хабар, дұрыс болса — null.</summary>
    string? Check(IFormFile photo);
    Task<string> StoreAsync(IFormFile photo);
    void Delete(string? relativePath);
}

/// <summary>
/// Студент фотосын тексеру және wwwroot/uploads/photos бумасына сақтау.
/// IFormFile файлдың қауіпсіз екенін дәлелдемейді, сондықтан бәрін серверде тексереміз.
/// </summary>
public class PhotoService(IWebHostEnvironment env, ILogger<PhotoService> logger) : IPhotoService
{
    public const int MaxSizeBytes = 2 * 1024 * 1024;
    public static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase) { ".jpg", ".jpeg", ".png" };
    private static readonly HashSet<string> AllowedMimeTypes = new(StringComparer.OrdinalIgnoreCase) { "image/jpeg", "image/png" };

    private string Folder => Path.Combine(env.WebRootPath, "uploads", "photos");

    public string? Check(IFormFile photo)
    {
        if (photo.Length > MaxSizeBytes)
            return "Фото көлемі 2 МБ-қа дейін болуы керек.";

        if (!AllowedExtensions.Contains(Path.GetExtension(photo.FileName)))
            return "Қате кеңейтім: тек .jpg, .jpeg, .png файлдарын жүктеуге болады.";

        if (!AllowedMimeTypes.Contains(photo.ContentType))
            return "Қате мазмұн түрі: тек image/jpeg немесе image/png.";

        if (!LooksLikeImage(photo))
            return "Файл зақымдалған немесе сурет емес.";

        return null;
    }

    public async Task<string> StoreAsync(IFormFile photo)
    {
        Directory.CreateDirectory(Folder);
        var fileName = $"{Guid.NewGuid()}{Path.GetExtension(photo.FileName).ToLowerInvariant()}";
        await using (var stream = new FileStream(Path.Combine(Folder, fileName), FileMode.CreateNew))
        {
            await photo.CopyToAsync(stream);
        }
        logger.LogInformation("Фото сақталды: {File}", fileName);
        return "/uploads/photos/" + fileName;
    }

    public void Delete(string? relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath)) return;
        var full = Path.Combine(Folder, Path.GetFileName(relativePath));
        if (File.Exists(full)) File.Delete(full);
    }

    // Алғашқы байттар: JPEG → FF D8 FF, PNG → 89 50 4E 47
    private static bool LooksLikeImage(IFormFile photo)
    {
        var buffer = new byte[4];
        using var s = photo.OpenReadStream();
        if (s.Read(buffer, 0, 4) < 4) return false;
        var jpeg = buffer[0] == 0xFF && buffer[1] == 0xD8 && buffer[2] == 0xFF;
        var png = buffer[0] == 0x89 && buffer[1] == 0x50 && buffer[2] == 0x4E && buffer[3] == 0x47;
        return jpeg || png;
    }
}
