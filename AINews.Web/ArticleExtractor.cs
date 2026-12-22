using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace AINews.Web;

public static class ArticleExtractor
{
    private const RegexOptions Options = RegexOptions.IgnoreCase | RegexOptions.Singleline;
    private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(2);

    public static string Extract(string html)
    {
        var candidates = new List<string>();
        foreach (Match script in Regex.Matches(html,
            @"<script\b[^>]*\btype\s*=\s*[""']application/ld\+json[""'][^>]*>(.*?)</script\s*>", Options, Timeout))
        {
            try
            {
                using var json = JsonDocument.Parse(script.Groups[1].Value.Trim());
                CollectBodies(json.RootElement, candidates);
            }
            catch (JsonException) { }
        }
        var structured = candidates.Select(ToText).OrderByDescending(t => t.Length).FirstOrDefault();
        if (structured?.Length >= 100) return structured;

        var clean = Regex.Replace(html,
            @"<(script|style|nav|footer|header|noscript|aside)\b[^>]*>.*?</\1\s*>", " ", Options, Timeout);
        candidates.Clear();
        foreach (Match match in Regex.Matches(clean, @"<(article|main)\b[^>]*>(.*?)</\1\s*>", Options, Timeout))
            candidates.Add(ToText(match.Groups[2].Value));
        var article = candidates.OrderByDescending(t => t.Length).FirstOrDefault();
        if (article?.Length >= 100) return article;

        var paragraphs = Regex.Matches(clean, @"<p\b[^>]*>(.*?)</p\s*>", Options, Timeout)
            .Select(m => ToText(m.Groups[1].Value)).Where(t => t.Length >= 40);
        var paragraphText = string.Join("\n\n", paragraphs);
        return paragraphText.Length >= 100 ? paragraphText : ToText(clean);
    }

    private static string ToText(string html) =>
        Regex.Replace(WebUtility.HtmlDecode(Regex.Replace(html, @"<[^>]+>", " ", Options, Timeout)),
            @"\s+", " ", Options, Timeout).Trim();

    private static void CollectBodies(JsonElement element, List<string> bodies)
    {
        if (element.ValueKind == JsonValueKind.Object)
        {
            foreach (var property in element.EnumerateObject())
            {
                if (property.Name.Equals("articleBody", StringComparison.OrdinalIgnoreCase) &&
                    property.Value.ValueKind == JsonValueKind.String)
                    bodies.Add(property.Value.GetString() ?? "");
                else if (property.Value.ValueKind is JsonValueKind.Object or JsonValueKind.Array)
                    CollectBodies(property.Value, bodies);
            }
        }
        else if (element.ValueKind == JsonValueKind.Array)
            foreach (var item in element.EnumerateArray()) CollectBodies(item, bodies);
    }
}
