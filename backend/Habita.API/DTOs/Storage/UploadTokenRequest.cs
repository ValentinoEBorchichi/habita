using System.ComponentModel.DataAnnotations;

namespace Habita.API.DTOs.Storage;

/// <summary>Body for POST /api/storage/upload-token. Both fields optional.</summary>
public record UploadTokenRequest(
    [MaxLength(100)] string? ContentType,
    [MaxLength(10)] string? FileExtension);
