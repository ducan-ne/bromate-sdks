// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>Which page to read, and what to answer with.</summary>
public sealed class NewScrape
{
    /// <summary>The page to read, with <c>https://</c> or <c>http://</c>.</summary>
    public required string Url { get; init; }

    /// <summary>
    /// The browser to read it in. It can be left out while only one that this key may use is online.
    /// </summary>
    public string? BrowserId { get; init; }

    /// <summary>
    /// What to answer with: <c>Markdown</c>, which it is when nothing is said, <c>Html</c> without what isn’t
    /// content, <c>RawHtml</c> as the page has it, the <c>Links</c> of the page, and a <c>Screenshot</c> of all of
    /// it.
    /// </summary>
    public IReadOnlyList<ScrapeFormat>? Formats { get; init; }

    /// <summary>
    /// Whether <c>Markdown</c> and <c>Html</c> leave out what is around the content, such as menus and footers. It
    /// is <see langword="true"/> when nothing is said.
    /// </summary>
    public bool? OnlyMainContent { get; init; }

    /// <summary>
    /// What has to be in the page before it is read, as a selector of Playwright: <c>.price</c>, or <c>text=In
    /// stock</c>.
    /// </summary>
    public string? WaitFor { get; init; }

    /// <summary>
    /// How long it may take, in milliseconds. It is 30000 when nothing is said, and 50000 at most.
    /// </summary>
    public long? Timeout { get; init; }
}
