using Microsoft.EntityFrameworkCore;
using shopersSTOP.Models;

namespace shopersSTOP.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Product> Products { get; set; }
        public DbSet<Category> Categories { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<CartItem> CartItems { get; set; }
        public DbSet<ContactMessage> ContactMessages { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<Category>().HasData(
                new Category { Id = 1, Name = "Footwear" },
                new Category { Id = 2, Name = "Apparel" },
                new Category { Id = 3, Name = "Accessories" },
                new Category { Id = 4, Name = "Electronics" }
            );

            modelBuilder.Entity<Product>().HasData(
                new Product { Id = 1, Name = "AeroPulse Runner Sneakers", Description = "Lightweight everyday running shoes with cushioned sole.", CategoryId = 1, Price = 3499m, ImageUrl = "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 2, Name = "Urban Oversized Hoodie", Description = "Heavyweight fleece streetwear hoodie for daily comfort.", CategoryId = 2, Price = 1899m, ImageUrl = "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 3, Name = "Chrono Minimalist Watch", Description = "Clean dial wristwatch with leather strap.", CategoryId = 3, Price = 4299m, ImageUrl = "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 4, Name = "Classic Denim Trucker Jacket", Description = "Structured indigo denim jacket for versatile layering.", CategoryId = 2, Price = 2799m, ImageUrl = "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 5, Name = "CourtPro Leather High-Tops", Description = "Classic court high-top sneakers with durable grip.", CategoryId = 1, Price = 3999m, ImageUrl = "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 6, Name = "Polarized Aviator Sunglasses", Description = "UV-protective polarized lenses with metal frame.", CategoryId = 3, Price = 1299m, ImageUrl = "https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 7, Name = "Everyday Tech Backpack", Description = "Padded laptop compartment with water-resistant fabric.", CategoryId = 3, Price = 2199m, ImageUrl = "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 8, Name = "Essential Cotton Polo Tee", Description = "Breathable pique cotton polo shirt.", CategoryId = 2, Price = 999m, ImageUrl = "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 9, Name = "PulseFit AMOLED Smartwatch", Description = "Fitness tracking, heart-rate monitor, and bright AMOLED display.", CategoryId = 4, Price = 2999m, ImageUrl = "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 10, Name = "NovaX 5G Smartphone (128GB)", Description = "Fast 5G processor, high-refresh display, and dual camera.", CategoryId = 4, Price = 18999m, ImageUrl = "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80" },
                new Product { Id = 11, Name = "VisionMax 43\" 4K Smart TV", Description = "Ultra HD 4K smart television with streaming apps and vivid HDR.", CategoryId = 4, Price = 24999m, ImageUrl = "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=600&q=80" }
            );
        }
    }
}