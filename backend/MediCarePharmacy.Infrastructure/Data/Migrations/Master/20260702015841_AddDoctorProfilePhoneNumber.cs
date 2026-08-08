using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MediCarePharmacy.Infrastructure.Data.Migrations.Master
{
    /// <inheritdoc />
    public partial class AddDoctorProfilePhoneNumber : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PhoneNumber",
                table: "DoctorProfiles",
                type: "nvarchar(30)",
                maxLength: 30,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PhoneNumber",
                table: "DoctorProfiles");
        }
    }
}
