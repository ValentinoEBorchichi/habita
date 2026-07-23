using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace Habita.API.Migrations
{
    /// <summary>
    /// Bloque A (parte 1): plataforma modular. Crea la tabla Modules (Fauna sembrado como
    /// primer módulo), renombra FaunaCategories → Categories (rename puro, sin pérdida de
    /// datos) y cuelga cada categoría de un módulo (ModuleId, las 23 existentes pasan a Fauna).
    /// El scaffold original generaba DropTable/CreateTable (EF no detecta renames de entidad);
    /// se reescribió a mano con RenameTable/RenameIndex/RENAME CONSTRAINT.
    /// </summary>
    public partial class BloqueA_ModulesAndCategories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Tabla nueva Modules + seed del módulo Fauna.
            migrationBuilder.CreateTable(
                name: "Modules",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Key = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: false),
                    Name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    DisplayOrder = table.Column<int>(type: "integer", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Modules", x => x.Id);
                });

            migrationBuilder.InsertData(
                table: "Modules",
                columns: new[] { "Id", "CreatedAt", "DisplayOrder", "IsActive", "Key", "Name" },
                values: new object[] { 1, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 10, true, "fauna", "Fauna urbana" });

            migrationBuilder.CreateIndex(
                name: "IX_Modules_IsActive",
                table: "Modules",
                column: "IsActive");

            migrationBuilder.CreateIndex(
                name: "IX_Modules_Key",
                table: "Modules",
                column: "Key",
                unique: true);

            // 2. Rename puro FaunaCategories → Categories (metadata-only en Postgres, los
            //    datos y la secuencia de identidad quedan intactos; pg_get_serial_sequence
            //    resuelve la secuencia por ownership, así que el setval del DbSeeder sigue andando).
            migrationBuilder.RenameTable(
                name: "FaunaCategories",
                newName: "Categories");

            migrationBuilder.Sql(
                "ALTER TABLE \"Categories\" RENAME CONSTRAINT \"PK_FaunaCategories\" TO \"PK_Categories\";");

            migrationBuilder.RenameIndex(
                name: "IX_FaunaCategories_Slug",
                table: "Categories",
                newName: "IX_Categories_Slug");

            migrationBuilder.RenameIndex(
                name: "IX_FaunaCategories_IsActive",
                table: "Categories",
                newName: "IX_Categories_IsActive");

            // FK entrante desde Alerts: mismo constraint, nombre nuevo (convención EF).
            migrationBuilder.Sql(
                "ALTER TABLE \"Alerts\" RENAME CONSTRAINT \"FK_Alerts_FaunaCategories_CategoryId\" TO \"FK_Alerts_Categories_CategoryId\";");

            // 3. Toda categoría pertenece a un módulo. DEFAULT 1 puebla las 23 filas existentes
            //    (→ Fauna); después se saca el default para que el modelo EF (sin HasDefaultValue)
            //    y la base queden alineados.
            migrationBuilder.AddColumn<int>(
                name: "ModuleId",
                table: "Categories",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            migrationBuilder.Sql(
                "ALTER TABLE \"Categories\" ALTER COLUMN \"ModuleId\" DROP DEFAULT;");

            migrationBuilder.CreateIndex(
                name: "IX_Categories_ModuleId",
                table: "Categories",
                column: "ModuleId");

            migrationBuilder.AddForeignKey(
                name: "FK_Categories_Modules_ModuleId",
                table: "Categories",
                column: "ModuleId",
                principalTable: "Modules",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Categories_Modules_ModuleId",
                table: "Categories");

            migrationBuilder.DropIndex(
                name: "IX_Categories_ModuleId",
                table: "Categories");

            migrationBuilder.DropColumn(
                name: "ModuleId",
                table: "Categories");

            migrationBuilder.Sql(
                "ALTER TABLE \"Alerts\" RENAME CONSTRAINT \"FK_Alerts_Categories_CategoryId\" TO \"FK_Alerts_FaunaCategories_CategoryId\";");

            migrationBuilder.RenameIndex(
                name: "IX_Categories_Slug",
                table: "Categories",
                newName: "IX_FaunaCategories_Slug");

            migrationBuilder.RenameIndex(
                name: "IX_Categories_IsActive",
                table: "Categories",
                newName: "IX_FaunaCategories_IsActive");

            migrationBuilder.Sql(
                "ALTER TABLE \"Categories\" RENAME CONSTRAINT \"PK_Categories\" TO \"PK_FaunaCategories\";");

            migrationBuilder.RenameTable(
                name: "Categories",
                newName: "FaunaCategories");

            migrationBuilder.DropTable(
                name: "Modules");
        }
    }
}
