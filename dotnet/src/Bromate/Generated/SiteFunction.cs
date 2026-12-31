// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Nodes;
using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>A function of a site.</summary>
public sealed class SiteFunction
{
    [JsonConstructor]
    internal SiteFunction()
    {
    }

    /// <summary>What the function is called.</summary>
    public required string Name { get; init; }

    /// <summary>
    /// What it does at most: <c>Read</c>, <c>Change</c> what only the user sees, or <c>Send</c> something to
    /// others.
    /// </summary>
    public required SiteLevel Level { get; init; }

    /// <summary>What it does.</summary>
    public required string About { get; init; }

    /// <summary>What goes into <c>Args</c>, in this order.</summary>
    public required IReadOnlyList<SiteParameter> Takes { get; init; }

    /// <summary>
    /// The JSON Schema of <c>Result</c>. An answer may have more than it says, as functions learn to tell more.
    /// Null: the function answers with nothing.
    /// </summary>
    public required JsonObject? Answers { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(SiteFunction),
        (nameof(Name), Name),
        (nameof(Level), Level),
        (nameof(About), About),
        (nameof(Takes), Takes),
        (nameof(Answers), Answers));
}
