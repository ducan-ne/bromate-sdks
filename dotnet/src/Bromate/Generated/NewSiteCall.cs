// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Nodes;

namespace Bromate;

/// <summary>What to give a function of a site, and where to call it.</summary>
public sealed class NewSiteCall
{
    /// <summary>What the function takes, in the order in which it takes it. Leave it out for nothing.</summary>
    public IReadOnlyList<JsonNode?>? Args { get; init; }

    /// <summary>
    /// The browser whose logins it works with. It can be left out while only one that this key may use is online.
    /// </summary>
    public string? BrowserId { get; init; }

    /// <summary>
    /// The session to do it in, whose files the function finds. Without it, all calls of this key in a browser
    /// share a session, which ends ten minutes after the last one.
    /// </summary>
    public string? SessionId { get; init; }

    /// <summary>
    /// Whether a person said yes to this call. It takes that to send something with a key that has to ask first.
    /// </summary>
    public bool? Confirmed { get; init; }
}
