using Microsoft.AspNetCore.Html;

namespace Web.MVC;

// Glyphs of the design-system Icon component (icons.ts); radio and play are exported from the Figma icon set.
public static class Icons
{
    private static readonly Dictionary<string, string> Paths = new()
    {
        ["check"] = """<path d="M20 6 9 17l-5-5"/>""",
        ["x"] = """<path d="M18 6 6 18"/><path d="m6 6 12 12"/>""",
        ["circle-check"] = """<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>""",
        ["circle-x"] = """<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>""",
        ["info"] = """<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>""",
        ["log-out"] = """<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>""",
        ["lock"] = """<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>""",
        ["pencil"] = """<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>""",
        ["trash"] = """<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>""",
        ["plus"] = """<path d="M5 12h14"/><path d="M12 5v14"/>""",
        ["loader"] = """<path d="M21 12a9 9 0 1 1-6.219-8.56"/>""",
        ["external-link"] = """<path d="M15 3H21V9"/><path d="M10 14L21 3"/><path d="M18 13V19C18 19.5304 17.7893 20.0391 17.4142 20.4142C17.0391 20.7893 16.5304 21 16 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V8C3 7.46957 3.21071 6.96086 3.58579 6.58579C3.96086 6.21071 4.46957 6 5 6H8"/>""",
        ["radio"] = """<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2C5.5 13.9 5.5 10.1 7.8 7.7"/><path d="M14 12C14 13.1046 13.1046 14 12 14C10.8954 14 10 13.1046 10 12C10 10.8954 10.8954 10 12 10C13.1046 10 14 10.8954 14 12Z"/><path d="M16.2 7.8C18.5 10.1 18.5 13.9 16.2 16.3"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>""",
        ["play"] = """<path d="M6 3L20 12L6 21V3Z"/>"""
    };

    public static IHtmlContent Svg(string name, int size, string? className = null)
    {
        var classes = string.Join(' ', new[] { "ds-icon", name == "loader" ? "ds-spin" : null, className }.Where(c => c != null));
        return new HtmlString(
            $"""<svg class="{classes}" width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{Paths[name]}</svg>""");
    }
}
