// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>A link of a page.</summary>
public sealed class ScrapedLink
{
    [JsonConstructor]
    internal ScrapedLink()
    {
    }

    /// <summary>Where it leads.</summary>
    public required string Url { get; init; }

    /// <summary>What it says. It is empty when it says nothing.</summary>
    public required string Text { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(ScrapedLink),
        (nameof(Url), Url),
        (nameof(Text), Text));
}
