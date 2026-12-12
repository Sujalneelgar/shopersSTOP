using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shopersSTOP.Data;
using shopersSTOP.Models;

namespace shopersSTOP.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CartController : ControllerBase
    {
        private readonly ApplicationDbContext _db;

        public CartController(ApplicationDbContext db)
        {
            _db = db;
        }

        public record AddItemRequest(int ProductId, int Quantity = 1);
        public record UpdateQtyRequest(int ProductId, int Delta);

        private int ResolveUserId()
        {
            if (User.Identity?.IsAuthenticated == true &&
                int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var authUserId))
            {
                return authUserId;
            }

            var guestId = HttpContext.Session.GetInt32("GuestUserId");
            if (!guestId.HasValue)
            {
                // Negative random ID distinguishes guest carts from real Users.Id (> 0)
                guestId = -Random.Shared.Next(100000, 99999999);
                HttpContext.Session.SetInt32("GuestUserId", guestId.Value);
            }
            return guestId.Value;
        }

        [HttpGet]
        public async Task<IActionResult> GetCart()
        {
            var userId = ResolveUserId();

            var rows = await (
                from c in _db.CartItems.AsNoTracking()
                join p in _db.Products.AsNoTracking() on c.ProductId equals p.Id
                join cat in _db.Categories.AsNoTracking() on p.CategoryId equals cat.Id into cats
                from cat in cats.DefaultIfEmpty()
                where c.UserId == userId
                select new
                {
                    Id = p.Id,
                    Name = p.Name,
                    Category = cat != null ? cat.Name : "General",
                    Price = p.Price,
                    Image = p.ImageUrl,
                    Qty = c.Quantity
                }
            ).ToListAsync();

            var subtotal = rows.Sum(r => r.Price * r.Qty);
            var totalCount = rows.Sum(r => r.Qty);

            return Ok(new { items = rows, subtotal, totalCount });
        }

        [HttpPost("add")]
        public async Task<IActionResult> AddItem([FromBody] AddItemRequest req)
        {
            if (req.Quantity < 1)
                return BadRequest(new { message = "Quantity must be at least 1." });

            if (!await _db.Products.AnyAsync(p => p.Id == req.ProductId))
                return NotFound(new { message = "Product not found." });

            var userId = ResolveUserId();
            var existing = await _db.CartItems
                .FirstOrDefaultAsync(c => c.UserId == userId && c.ProductId == req.ProductId);

            if (existing != null)
            {
                existing.Quantity += req.Quantity;
            }
            else
            {
                _db.CartItems.Add(new CartItem
                {
                    UserId = userId,
                    ProductId = req.ProductId,
                    Quantity = req.Quantity
                });
            }

            await _db.SaveChangesAsync();
            return await GetCart();
        }

        [HttpPost("update-qty")]
        public async Task<IActionResult> UpdateQty([FromBody] UpdateQtyRequest req)
        {
            var userId = ResolveUserId();
            var existing = await _db.CartItems
                .FirstOrDefaultAsync(c => c.UserId == userId && c.ProductId == req.ProductId);

            if (existing != null)
            {
                existing.Quantity += req.Delta;
                if (existing.Quantity <= 0)
                    _db.CartItems.Remove(existing);

                await _db.SaveChangesAsync();
            }

            return await GetCart();
        }

        [HttpPost("checkout")]
        public async Task<IActionResult> Checkout()
        {
            var userId = ResolveUserId();
            var items = await _db.CartItems.Where(c => c.UserId == userId).ToListAsync();
            if (items.Count == 0)
                return BadRequest(new { message = "Your cart is empty." });

            _db.CartItems.RemoveRange(items);
            await _db.SaveChangesAsync();

            return Ok(new { message = "Order placed successfully!" });
        }
    }
}