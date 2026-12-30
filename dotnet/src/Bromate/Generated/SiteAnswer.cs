// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Nodes;
using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What came of a call.</summary>
public sealed class SiteAnswer
{
    [JsonConstructor]
    internal SiteAnswer()
    {
    }

    /// <summary>The browser it was done in.</summary>
    public required string BrowserId { get; init; }

    /// <summary>The session it was done in. Files that the function saved are among its files.</summary>
    public required string SessionId { get; init; }

    /// <summary>
    /// What the function answered. For one that opens a page it is an object with its <c>Url</c>, and the page
    /// stays open in the session.
    /// </summary>
    public required JsonNode? Result { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(SiteAnswer),
        (nameof(BrowserId), BrowserId),
        (nameof(SessionId), SessionId),
        (nameof(Result), Result));
}
