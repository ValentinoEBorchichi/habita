using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Habita.API.Migrations
{
    /// <inheritdoc />
    // Bloque C: el enum NotificationType se guarda como string en Notifications.Type
    // (HasConversion<string>). Al renombrar sus valores para alinearlos con la entidad Report,
    // las filas ya escritas conservan el string viejo; esta migración las reescribe. Es puro
    // UPDATE de datos (sin cambio de esquema → snapshot idéntico). Reversible.
    public partial class BloqueC_NotificationTypeRename : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE \"Notifications\" SET \"Type\" = 'ReportStatusChanged' WHERE \"Type\" = 'AlertStatusChanged';");
            migrationBuilder.Sql("UPDATE \"Notifications\" SET \"Type\" = 'NewReportNearby' WHERE \"Type\" = 'NewAlertNearby';");
            migrationBuilder.Sql("UPDATE \"Notifications\" SET \"Type\" = 'ReportConfirmed' WHERE \"Type\" = 'AlertConfirmed';");
            migrationBuilder.Sql("UPDATE \"Notifications\" SET \"Type\" = 'ReportResolved' WHERE \"Type\" = 'AlertResolved';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE \"Notifications\" SET \"Type\" = 'AlertStatusChanged' WHERE \"Type\" = 'ReportStatusChanged';");
            migrationBuilder.Sql("UPDATE \"Notifications\" SET \"Type\" = 'NewAlertNearby' WHERE \"Type\" = 'NewReportNearby';");
            migrationBuilder.Sql("UPDATE \"Notifications\" SET \"Type\" = 'AlertConfirmed' WHERE \"Type\" = 'ReportConfirmed';");
            migrationBuilder.Sql("UPDATE \"Notifications\" SET \"Type\" = 'AlertResolved' WHERE \"Type\" = 'ReportResolved';");
        }
    }
}
