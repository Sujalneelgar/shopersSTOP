using Microsoft.AspNetCore.Mvc;
using shopersSTOP.Data;
using shopersSTOP.Models;

namespace shopersSTOP.Controllers
{
    public class HomeController : Controller
    {
        private readonly ApplicationDbContext _db;

        public HomeController(ApplicationDbContext db)
        {
            _db = db;
        }

        public IActionResult Index() => View();

        public IActionResult Privacy() => View();

        public IActionResult Contact() => View();

        public record ContactRequest(string Name, string Email, string Topic, string Message);

        [HttpPost("/api/contact")]
        public async Task<IActionResult> SubmitContact([FromBody] ContactRequest req)
        {
            if (string.IsNullOrWhiteSpace(req.Name) || string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Message))
                return BadRequest(new { message = "Name, email, and message are required." });

            _db.ContactMessages.Add(new ContactMessage
            {
                Name = req.Name.Trim(),
                Email = req.Email.Trim(),
                Topic = string.IsNullOrWhiteSpace(req.Topic) ? "General Inquiry" : req.Topic.Trim(),
                Message = req.Message.Trim()
            });

            await _db.SaveChangesAsync();
            return Ok(new { message = $"Thanks {req.Name.Trim()}! Your message has been saved." });
        }
    }
}