using System.Net;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;

namespace shopersSTOP.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AiAssistantController : ControllerBase
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _configuration;

        public AiAssistantController(IHttpClientFactory httpClientFactory, IConfiguration configuration)
        {
            _httpClientFactory = httpClientFactory;
            _configuration = configuration;
        }

        public class ChatRequest
        {
            public string Message { get; set; } = string.Empty;
            public string CatalogContext { get; set; } = string.Empty;
        }

        [HttpPost("ask")]
        public async Task<IActionResult> Ask([FromBody] ChatRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Message))
                return BadRequest(new { reply = "Please enter a question." });

            var apiKey = _configuration["Gemini:ApiKey"]?.Trim();
            var configuredModel = _configuration["Gemini:Model"]?.Trim();

            if (string.IsNullOrWhiteSpace(apiKey) || apiKey == "PASTE_YOUR_GEMINI_API_KEY_HERE")
                return Ok(new { reply = "Add your Gemini API key in appsettings.json to enable live responses." });

            // Candidate models: configured model first, then lighter fallback models if 503 occurs
            var candidateModels = new List<string>();
            if (!string.IsNullOrWhiteSpace(configuredModel))
                candidateModels.Add(configuredModel);

            foreach (var fallback in new[] { "gemini-3.8-flash", "gemini-3.5-flash-lite" })
            {
                if (!candidateModels.Contains(fallback, StringComparer.OrdinalIgnoreCase))
                    candidateModels.Add(fallback);
            }

            var systemPrompt =
                "You are the friendly, concise AI Shopping Assistant for ShopersSTOP (an Indian e-commerce store). " +
                "Recommend products strictly from the provided catalog below, mention prices in ₹ (INR), " +
                "and remind users of code STOP20 for orders over ₹1,499 when relevant. Keep replies under 3 short sentences.\n\n" +
                $"Store Catalog:\n{request.CatalogContext}";

            var payload = new
            {
                contents = new[]
                {
                    new
                    {
                        role = "user",
                        parts = new[]
                        {
                            new { text = $"{systemPrompt}\n\nCustomer Question: {request.Message}" }
                        }
                    }
                }
            };

            var serializedPayload = JsonSerializer.Serialize(payload);
            var client = _httpClientFactory.CreateClient();
            string lastErrorDetail = "Service temporarily busy.";

            foreach (var model in candidateModels)
            {
                var url = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey}";

                for (int attempt = 1; attempt <= 2; attempt++)
                {
                    using var content = new StringContent(serializedPayload, Encoding.UTF8, "application/json");
                    var response = await client.PostAsync(url, content);
                    var jsonResponse = await response.Content.ReadAsStringAsync();

                    if (response.IsSuccessStatusCode)
                    {
                        using var doc = JsonDocument.Parse(jsonResponse);
                        var replyText = doc.RootElement
                            .GetProperty("candidates")[0]
                            .GetProperty("content")
                            .GetProperty("parts")[0]
                            .GetProperty("text")
                            .GetString();

                        if (!string.IsNullOrWhiteSpace(replyText))
                            return Ok(new { reply = replyText });
                    }

                    try
                    {
                        using var errDoc = JsonDocument.Parse(jsonResponse);
                        lastErrorDetail = errDoc.RootElement
                            .GetProperty("error")
                            .GetProperty("message")
                            .GetString() ?? lastErrorDetail;
                    }
                    catch
                    {
                        lastErrorDetail = $"HTTP {(int)response.StatusCode}";
                    }

                    // Only retry on 429 or 503; break immediately for 400/401/403/404
                    if (response.StatusCode == HttpStatusCode.TooManyRequests ||
                        response.StatusCode == HttpStatusCode.ServiceUnavailable)
                    {
                        if (attempt < 2)
                            await Task.Delay(1200 * attempt);
                    }
                    else
                    {
                        break;
                    }
                }
            }

            // Graceful fallback so users still get catalog help during high demand
            var fallbackReply = BuildCatalogFallback(request.Message, request.CatalogContext, lastErrorDetail);
            return Ok(new { reply = fallbackReply });
        }

        private static string BuildCatalogFallback(string message, string catalogContext, string errorDetail)
        {
            var q = message.ToLowerInvariant();
            if (q.Contains("winter") || q.Contains("hoodie") || q.Contains("jacket"))
            {
                return "High demand right now, so here is a quick pick: pair the Urban Oversized Hoodie (₹1,899) or Classic Denim Trucker Jacket (₹2,799) with CourtPro Leather High-Tops (₹3,999). Use code STOP20 on orders over ₹1,499!";
            }
            if (q.Contains("sneaker") || q.Contains("shoe") || q.Contains("footwear"))
            {
                return "High demand right now, so here is a quick pick: AeroPulse Runner Sneakers (₹3,499) and CourtPro Leather High-Tops (₹3,999) are top footwear options. Use code STOP20 on orders over ₹1,499!";
            }
            if (q.Contains("code") || q.Contains("discount") || q.Contains("promo"))
            {
                return "Use code STOP20 for savings on orders over ₹1,499, plus free express shipping above ₹1,499.";
            }

            return $"AI servers are seeing high demand ({errorDetail}). Try asking again in a moment or check our trending items like AeroPulse Runner Sneakers (₹3,499) and Urban Oversized Hoodie (₹1,899) with code STOP20!";
        }
    }
}