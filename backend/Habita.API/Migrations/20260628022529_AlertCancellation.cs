using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Habita.API.Migrations
{
    /// <inheritdoc />
    public partial class AlertCancellation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AnonymousReporterId",
                table: "Alerts",
                type: "character varying(450)",
                maxLength: 450,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AnonymousReporterId",
                table: "Alerts");
        }
    }
}
