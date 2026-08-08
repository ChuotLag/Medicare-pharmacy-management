using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MediCarePharmacy.Infrastructure.Data.Migrations.Store
{
    /// <inheritdoc />
    public partial class AddOrderPatientClinicalNote : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PatientClinicalNote",
                table: "Orders",
                type: "nvarchar(2000)",
                maxLength: 2000,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PatientClinicalNote",
                table: "Orders");
        }
    }
}
