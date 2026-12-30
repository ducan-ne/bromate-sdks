// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What a page had to say. Bromate doesn’t keep it.</summary>
public sealed class ScrapedPage
{
    [JsonConstructor]
    internal ScrapedPage()
    {
    }

    /// <summary>The browser it was read in.</summary>
    public required string BrowserId { get; init; }

    /// <summary>Where the page is, after the site sent the browser elsewhere.</summary>
    public required string Url { get; init; }

    /// <summary>
    /// What the site answered with: <c>200</c>, or <c>404</c> with the page it has for that.
    /// <see langword="null"/> when it isn’t known, as for a page the browser had already.
    /// </summary>
    public required long? StatusCode { get; init; }

    /// <summary>The title of the page. It is empty when it has none.</summary>
    public required string Title { get; init; }

    /// <summary>What the page says it is about.</summary>
    public required string? Description { get; init; }

    /// <summary>The language the page says it is in, such as <c>en</c> or <c>pt-BR</c>.</summary>
    public required string? Language { get; init; }

    /// <summary>What the page says, as Markdown. Only there when it was asked for.</summary>
    public string? Markdown { get; init; }

    /// <summary>
    /// What the page says, as HTML without scripts, styles and classes. Only there when it was asked for.
    /// </summary>
    public string? Html { get; init; }

    /// <summary>
    /// The HTML of the page as it was when it was read, with everything in it. Only there when it was asked for.
    /// </summary>
    public string? RawHtml { get; init; }

    /// <summary>Where the page leads to, each address once. Only there when it was asked for.</summary>
    public IReadOnlyList<ScrapedLink>? Links { get; init; }

    /// <summary>A picture of the whole page, as a JPEG in base64. Only there when it was asked for.</summary>
    public string? Screenshot { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(ScrapedPage),
        (nameof(BrowserId), BrowserId),
        (nameof(Url), Url),
        (nameof(StatusCode), StatusCode),
        (nameof(Title), Title),
        (nameof(Description), Description),
        (nameof(Language), Language),
        (nameof(Markdown), Markdown),
        (nameof(Html), Html),
        (nameof(RawHtml), RawHtml),
        (nameof(Links), Links),
        (nameof(Screenshot), Screenshot));
}
