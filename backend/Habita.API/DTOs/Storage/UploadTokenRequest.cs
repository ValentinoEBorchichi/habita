using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Storage;

// Cuerpo de POST /api/storage/upload-token. Ambos campos son opcionales.
public record UploadTokenRequest(
    [MaxLength(100)] string? ContentType,
    [MaxLength(10)] string? FileExtension);
