// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>A site with its functions.</summary>
public sealed class SiteDescription
{
    [JsonConstructor]
    internal SiteDescription()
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

    /// <summary>What is true of all of its functions, such as how things are called there.</summary>
    public required string About { get; init; }

    /// <summary>Its functions.</summary>
    public required IReadOnlyList<SiteFunction> Functions { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(SiteDescription),
        (nameof(Name), Name),
        (nameof(Title), Title),
        (nameof(Access), Access),
        (nameof(About), About),
        (nameof(Functions), Functions));
}
