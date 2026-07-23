using System.ComponentModel.DataAnnotations;
using Habita.API.DTOs.Reports;
using Habita.API.Models.Enums;

namespace Habita.Tests;

// Prueba la validación de DataAnnotations de CreateReportRequest.Priority en aislamiento
// (Validator.TryValidateObject), sin necesitar levantar el pipeline HTTP completo.
public class CreateReportRequestValidationTests
{
    private static CreateReportRequest Request(Priority priority) => new(
        CategoryId: 1, Priority: priority, Latitude: -27.45, Longitude: -58.98,
        Address: "Test 123, Resistencia", Description: null, PhotoUrl: null, OrganizationId: null);

    [Theory]
    [InlineData(Priority.Low)]
    [InlineData(Priority.Medium)]
    [InlineData(Priority.High)]
    public void Valid_priority_values_pass_validation(Priority priority)
    {
        var request = Request(priority);
        var results = new List<ValidationResult>();

        var isValid = Validator.TryValidateObject(
            request, new ValidationContext(request), results, validateAllProperties: true);

        Assert.True(isValid);
    }

    [Fact]
    public void An_out_of_range_priority_is_rejected()
    {
        // Reproduce lo que pasó vía POST /api/reports con "priority": 3 en el body: el
        // JsonStringEnumConverter global (Program.cs) tiene allowIntegerValues: true por
        // defecto, así que deserializa un entero crudo sin quejarse en un valor de CLR
        // "legal" pero sin nombre — (Priority)3. [EnumDataType] NO agarra esto (da por válido
        // cualquier valor ya tipado como Priority, sin chequear que sea un miembro nombrado);
        // por eso CreateReportRequest valida con IValidatableObject + Enum.IsDefined.
        var request = Request((Priority)3);
        var results = new List<ValidationResult>();

        var isValid = Validator.TryValidateObject(
            request, new ValidationContext(request), results, validateAllProperties: true);

        Assert.False(isValid);
        Assert.Contains(results, r => r.MemberNames.Contains(nameof(CreateReportRequest.Priority)));
    }
}
