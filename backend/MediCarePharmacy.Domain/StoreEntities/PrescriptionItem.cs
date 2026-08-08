namespace MediCarePharmacy.Domain.StoreEntities;

public class PrescriptionItem
{
    public Guid Id { get; set; }
    public Guid PrescriptionId { get; set; }
    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public string? Note { get; set; }

    public Prescription? Prescription { get; set; }
    public Product? Product { get; set; }
}
