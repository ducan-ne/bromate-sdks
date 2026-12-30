// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>A site that functions are built in for.</summary>
public sealed class Site
{
    [JsonConstructor]
    internal Site()
    {
    }

    /// <summary>What the site is called here.</summary>
    public required string Name { get; init; }

    /// <summary>What people call it.</summary>
    public required string Title { get; init; }

    /// <summary>
    /// What this key may do there. Each allows what comes before it as well: <c>None</c>, <c>Read</c>,
    /// <c>Change</c> what only the user sees, <c>Ask</c> to send something to others once a person said yes, and
    /// <c>Send</c>.
    /// </summary>
    public required SiteAccess Access { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(Site),
        (nameof(Name), Name),
        (nameof(Title), Title),
        (nameof(Access), Access));
}
