using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Habita.API.Migrations
{
    /// <summary>
    /// Bloque A (parte 2): rename Alert → Report en todo el schema (Alerts→Reports,
    /// AlertValidations→ReportValidations, AlertFollows→ReportFollows,
    /// AlertStatusLogs→ReportStatusLogs, Notifications.AlertId→ReportId) + columna JSONB
    /// Metadata para la metadata específica de módulo. Todo rename puro de Postgres
    /// (metadata-only): mismos datos, ids, fechas y relaciones. El scaffold original generaba
    /// DropTable/CreateTable (EF no detecta renames de entidad); se reescribió a mano.
    /// El contrato HTTP/SignalR no cambia (rutas /api/alerts, eventos, payloads).
    /// </summary>
    public partial class BloqueA_ReportRename : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // --- Alerts → Reports -------------------------------------------------------
            migrationBuilder.RenameTable(name: "Alerts", newName: "Reports");

            migrationBuilder.Sql("ALTER TABLE \"Reports\" RENAME CONSTRAINT \"PK_Alerts\" TO \"PK_Reports\";");
            migrationBuilder.Sql("ALTER TABLE \"Reports\" RENAME CONSTRAINT \"FK_Alerts_AspNetUsers_ReporterId\" TO \"FK_Reports_AspNetUsers_ReporterId\";");
            migrationBuilder.Sql("ALTER TABLE \"Reports\" RENAME CONSTRAINT \"FK_Alerts_Categories_CategoryId\" TO \"FK_Reports_Categories_CategoryId\";");
            migrationBuilder.Sql("ALTER TABLE \"Reports\" RENAME CONSTRAINT \"FK_Alerts_Organizations_OrganizationId\" TO \"FK_Reports_Organizations_OrganizationId\";");

            migrationBuilder.RenameIndex(name: "IX_Alerts_CategoryId", table: "Reports", newName: "IX_Reports_CategoryId");
            migrationBuilder.RenameIndex(name: "IX_Alerts_CreatedAt", table: "Reports", newName: "IX_Reports_CreatedAt");
            migrationBuilder.RenameIndex(name: "IX_Alerts_Latitude_Longitude", table: "Reports", newName: "IX_Reports_Latitude_Longitude");
            migrationBuilder.RenameIndex(name: "IX_Alerts_OrganizationId", table: "Reports", newName: "IX_Reports_OrganizationId");
            migrationBuilder.RenameIndex(name: "IX_Alerts_ReporterId", table: "Reports", newName: "IX_Reports_ReporterId");
            migrationBuilder.RenameIndex(name: "IX_Alerts_Status", table: "Reports", newName: "IX_Reports_Status");

            // --- AlertValidations → ReportValidations -----------------------------------
            migrationBuilder.RenameTable(name: "AlertValidations", newName: "ReportValidations");
            migrationBuilder.RenameColumn(name: "AlertId", table: "ReportValidations", newName: "ReportId");

            migrationBuilder.Sql("ALTER TABLE \"ReportValidations\" RENAME CONSTRAINT \"PK_AlertValidations\" TO \"PK_ReportValidations\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportValidations\" RENAME CONSTRAINT \"FK_AlertValidations_Alerts_AlertId\" TO \"FK_ReportValidations_Reports_ReportId\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportValidations\" RENAME CONSTRAINT \"FK_AlertValidations_AspNetUsers_UserId\" TO \"FK_ReportValidations_AspNetUsers_UserId\";");

            migrationBuilder.RenameIndex(name: "IX_AlertValidations_AlertId_UserId", table: "ReportValidations", newName: "IX_ReportValidations_ReportId_UserId");
            migrationBuilder.RenameIndex(name: "IX_AlertValidations_UserId", table: "ReportValidations", newName: "IX_ReportValidations_UserId");

            // --- AlertFollows → ReportFollows -------------------------------------------
            migrationBuilder.RenameTable(name: "AlertFollows", newName: "ReportFollows");
            migrationBuilder.RenameColumn(name: "AlertId", table: "ReportFollows", newName: "ReportId");

            migrationBuilder.Sql("ALTER TABLE \"ReportFollows\" RENAME CONSTRAINT \"PK_AlertFollows\" TO \"PK_ReportFollows\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportFollows\" RENAME CONSTRAINT \"FK_AlertFollows_Alerts_AlertId\" TO \"FK_ReportFollows_Reports_ReportId\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportFollows\" RENAME CONSTRAINT \"FK_AlertFollows_AspNetUsers_UserId\" TO \"FK_ReportFollows_AspNetUsers_UserId\";");

            migrationBuilder.RenameIndex(name: "IX_AlertFollows_AlertId_UserId", table: "ReportFollows", newName: "IX_ReportFollows_ReportId_UserId");
            migrationBuilder.RenameIndex(name: "IX_AlertFollows_UserId", table: "ReportFollows", newName: "IX_ReportFollows_UserId");

            // --- AlertStatusLogs → ReportStatusLogs -------------------------------------
            migrationBuilder.RenameTable(name: "AlertStatusLogs", newName: "ReportStatusLogs");
            migrationBuilder.RenameColumn(name: "AlertId", table: "ReportStatusLogs", newName: "ReportId");

            migrationBuilder.Sql("ALTER TABLE \"ReportStatusLogs\" RENAME CONSTRAINT \"PK_AlertStatusLogs\" TO \"PK_ReportStatusLogs\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportStatusLogs\" RENAME CONSTRAINT \"FK_AlertStatusLogs_Alerts_AlertId\" TO \"FK_ReportStatusLogs_Reports_ReportId\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportStatusLogs\" RENAME CONSTRAINT \"FK_AlertStatusLogs_AspNetUsers_AuthorityId\" TO \"FK_ReportStatusLogs_AspNetUsers_AuthorityId\";");

            migrationBuilder.RenameIndex(name: "IX_AlertStatusLogs_AlertId", table: "ReportStatusLogs", newName: "IX_ReportStatusLogs_ReportId");
            migrationBuilder.RenameIndex(name: "IX_AlertStatusLogs_AuthorityId", table: "ReportStatusLogs", newName: "IX_ReportStatusLogs_AuthorityId");

            // --- Notifications: solo la columna/FK hacia la tabla padre -----------------
            migrationBuilder.RenameColumn(name: "AlertId", table: "Notifications", newName: "ReportId");
            migrationBuilder.Sql("ALTER TABLE \"Notifications\" RENAME CONSTRAINT \"FK_Notifications_Alerts_AlertId\" TO \"FK_Notifications_Reports_ReportId\";");
            migrationBuilder.RenameIndex(name: "IX_Notifications_AlertId", table: "Notifications", newName: "IX_Notifications_ReportId");

            // --- Metadata JSONB (A3) ----------------------------------------------------
            migrationBuilder.AddColumn<string>(
                name: "Metadata",
                table: "Reports",
                type: "jsonb",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "Metadata", table: "Reports");

            // Notifications
            migrationBuilder.RenameIndex(name: "IX_Notifications_ReportId", table: "Notifications", newName: "IX_Notifications_AlertId");
            migrationBuilder.Sql("ALTER TABLE \"Notifications\" RENAME CONSTRAINT \"FK_Notifications_Reports_ReportId\" TO \"FK_Notifications_Alerts_AlertId\";");
            migrationBuilder.RenameColumn(name: "ReportId", table: "Notifications", newName: "AlertId");

            // ReportStatusLogs → AlertStatusLogs
            migrationBuilder.RenameIndex(name: "IX_ReportStatusLogs_AuthorityId", table: "ReportStatusLogs", newName: "IX_AlertStatusLogs_AuthorityId");
            migrationBuilder.RenameIndex(name: "IX_ReportStatusLogs_ReportId", table: "ReportStatusLogs", newName: "IX_AlertStatusLogs_AlertId");
            migrationBuilder.Sql("ALTER TABLE \"ReportStatusLogs\" RENAME CONSTRAINT \"FK_ReportStatusLogs_AspNetUsers_AuthorityId\" TO \"FK_AlertStatusLogs_AspNetUsers_AuthorityId\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportStatusLogs\" RENAME CONSTRAINT \"FK_ReportStatusLogs_Reports_ReportId\" TO \"FK_AlertStatusLogs_Alerts_AlertId\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportStatusLogs\" RENAME CONSTRAINT \"PK_ReportStatusLogs\" TO \"PK_AlertStatusLogs\";");
            migrationBuilder.RenameColumn(name: "ReportId", table: "ReportStatusLogs", newName: "AlertId");
            migrationBuilder.RenameTable(name: "ReportStatusLogs", newName: "AlertStatusLogs");

            // ReportFollows → AlertFollows
            migrationBuilder.RenameIndex(name: "IX_ReportFollows_UserId", table: "ReportFollows", newName: "IX_AlertFollows_UserId");
            migrationBuilder.RenameIndex(name: "IX_ReportFollows_ReportId_UserId", table: "ReportFollows", newName: "IX_AlertFollows_AlertId_UserId");
            migrationBuilder.Sql("ALTER TABLE \"ReportFollows\" RENAME CONSTRAINT \"FK_ReportFollows_AspNetUsers_UserId\" TO \"FK_AlertFollows_AspNetUsers_UserId\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportFollows\" RENAME CONSTRAINT \"FK_ReportFollows_Reports_ReportId\" TO \"FK_AlertFollows_Alerts_AlertId\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportFollows\" RENAME CONSTRAINT \"PK_ReportFollows\" TO \"PK_AlertFollows\";");
            migrationBuilder.RenameColumn(name: "ReportId", table: "ReportFollows", newName: "AlertId");
            migrationBuilder.RenameTable(name: "ReportFollows", newName: "AlertFollows");

            // ReportValidations → AlertValidations
            migrationBuilder.RenameIndex(name: "IX_ReportValidations_UserId", table: "ReportValidations", newName: "IX_AlertValidations_UserId");
            migrationBuilder.RenameIndex(name: "IX_ReportValidations_ReportId_UserId", table: "ReportValidations", newName: "IX_AlertValidations_AlertId_UserId");
            migrationBuilder.Sql("ALTER TABLE \"ReportValidations\" RENAME CONSTRAINT \"FK_ReportValidations_AspNetUsers_UserId\" TO \"FK_AlertValidations_AspNetUsers_UserId\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportValidations\" RENAME CONSTRAINT \"FK_ReportValidations_Reports_ReportId\" TO \"FK_AlertValidations_Alerts_AlertId\";");
            migrationBuilder.Sql("ALTER TABLE \"ReportValidations\" RENAME CONSTRAINT \"PK_ReportValidations\" TO \"PK_AlertValidations\";");
            migrationBuilder.RenameColumn(name: "ReportId", table: "ReportValidations", newName: "AlertId");
            migrationBuilder.RenameTable(name: "ReportValidations", newName: "AlertValidations");

            // Reports → Alerts
            migrationBuilder.RenameIndex(name: "IX_Reports_Status", table: "Reports", newName: "IX_Alerts_Status");
            migrationBuilder.RenameIndex(name: "IX_Reports_ReporterId", table: "Reports", newName: "IX_Alerts_ReporterId");
            migrationBuilder.RenameIndex(name: "IX_Reports_OrganizationId", table: "Reports", newName: "IX_Alerts_OrganizationId");
            migrationBuilder.RenameIndex(name: "IX_Reports_Latitude_Longitude", table: "Reports", newName: "IX_Alerts_Latitude_Longitude");
            migrationBuilder.RenameIndex(name: "IX_Reports_CreatedAt", table: "Reports", newName: "IX_Alerts_CreatedAt");
            migrationBuilder.RenameIndex(name: "IX_Reports_CategoryId", table: "Reports", newName: "IX_Alerts_CategoryId");
            migrationBuilder.Sql("ALTER TABLE \"Reports\" RENAME CONSTRAINT \"FK_Reports_Organizations_OrganizationId\" TO \"FK_Alerts_Organizations_OrganizationId\";");
            migrationBuilder.Sql("ALTER TABLE \"Reports\" RENAME CONSTRAINT \"FK_Reports_Categories_CategoryId\" TO \"FK_Alerts_Categories_CategoryId\";");
            migrationBuilder.Sql("ALTER TABLE \"Reports\" RENAME CONSTRAINT \"FK_Reports_AspNetUsers_ReporterId\" TO \"FK_Alerts_AspNetUsers_ReporterId\";");
            migrationBuilder.Sql("ALTER TABLE \"Reports\" RENAME CONSTRAINT \"PK_Reports\" TO \"PK_Alerts\";");
            migrationBuilder.RenameTable(name: "Reports", newName: "Alerts");
        }
    }
}
