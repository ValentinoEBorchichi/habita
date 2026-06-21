using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Habita.API.Migrations
{
    /// <inheritdoc />
    public partial class CaminoA_PriorityAndCategories : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "DangerLevel",
                table: "Alerts",
                newName: "Priority");

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 1,
                columns: new[] { "DisplayOrder", "IconKey" },
                values: new object[] { 30, "fish" });

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 2,
                column: "DisplayOrder",
                value: 32);

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 3,
                column: "DisplayOrder",
                value: 31);

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 4,
                column: "DisplayOrder",
                value: 33);

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 5,
                columns: new[] { "DisplayOrder", "IconKey", "Name", "Slug" },
                values: new object[] { 37, "feather", "Ave silvestre", "ave-silvestre" });

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 6,
                column: "DisplayOrder",
                value: 90);

            migrationBuilder.InsertData(
                table: "FaunaCategories",
                columns: new[] { "Id", "CreatedAt", "DisplayOrder", "IconKey", "IsActive", "Name", "Slug" },
                values: new object[,]
                {
                    { 7, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 10, "dog", true, "Perro", "perro" },
                    { 8, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 11, "cat", true, "Gato", "gato" },
                    { 9, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 12, "rabbit", true, "Conejo", "conejo" },
                    { 10, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 13, "egg", true, "Gallina", "gallina" },
                    { 11, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 14, "bird", true, "Pájaro doméstico", "pajaro-domestico" },
                    { 12, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 20, "paw-print", true, "Caballo", "caballo" },
                    { 13, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 21, "milk", true, "Vaca", "vaca" },
                    { 14, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 22, "piggy-bank", true, "Chancho", "chancho" },
                    { 15, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 23, "paw-print", true, "Cabra", "cabra" },
                    { 16, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 24, "paw-print", true, "Oveja", "oveja" },
                    { 17, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 34, "paw-print", true, "Lagarto (overo)", "lagarto" },
                    { 18, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 35, "paw-print", true, "Zorro", "zorro" },
                    { 19, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 36, "mouse", true, "Comadreja", "comadreja" },
                    { 20, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 38, "turtle", true, "Tortuga", "tortuga" },
                    { 21, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 39, "paw-print", true, "Murciélago", "murcielago" },
                    { 22, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 40, "bug", true, "Insecto", "insecto" },
                    { 23, new DateTime(2026, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc), 41, "bug", true, "Alacrán", "alacran" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 7);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 8);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 9);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 10);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 11);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 12);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 13);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 14);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 15);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 16);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 17);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 18);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 19);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 20);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 21);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 22);

            migrationBuilder.DeleteData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 23);

            migrationBuilder.RenameColumn(
                name: "Priority",
                table: "Alerts",
                newName: "DangerLevel");

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 1,
                columns: new[] { "DisplayOrder", "IconKey" },
                values: new object[] { 1, "turtle" });

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 2,
                column: "DisplayOrder",
                value: 2);

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 3,
                column: "DisplayOrder",
                value: 3);

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 4,
                column: "DisplayOrder",
                value: 4);

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 5,
                columns: new[] { "DisplayOrder", "IconKey", "Name", "Slug" },
                values: new object[] { 5, "bird", "Ave", "ave" });

            migrationBuilder.UpdateData(
                table: "FaunaCategories",
                keyColumn: "Id",
                keyValue: 6,
                column: "DisplayOrder",
                value: 6);
        }
    }
}
