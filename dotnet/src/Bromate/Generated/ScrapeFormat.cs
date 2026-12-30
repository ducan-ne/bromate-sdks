// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What each of <see cref="NewScrape.Formats"/> can be. A value this version doesn't know yet is kept as it is.</summary>
/// <param name="Value">What the API calls it.</param>
[JsonConverter(typeof(ApiValueConverter<ScrapeFormat>))]
public readonly record struct ScrapeFormat(string Value) : IApiValue<ScrapeFormat>
{
    /// <summary><c>markdown</c></summary>
    public static ScrapeFormat Markdown { get; } = new("markdown");

    /// <summary><c>html</c></summary>
    public static ScrapeFormat Html { get; } = new("html");

    /// <summary><c>rawHtml</c></summary>
    public static ScrapeFormat RawHtml { get; } = new("rawHtml");

    /// <summary><c>links</c></summary>
    public static ScrapeFormat Links { get; } = new("links");

    /// <summary><c>screenshot</c></summary>
    public static ScrapeFormat Screenshot { get; } = new("screenshot");

    /// <summary>What the API calls it.</summary>
    public override string ToString() => Value;

    static ScrapeFormat IApiValue<ScrapeFormat>.Of(string value) => new(value);
}
