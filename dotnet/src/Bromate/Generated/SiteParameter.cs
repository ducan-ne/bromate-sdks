// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Nodes;
using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What a function takes at one place of <c>Args</c>.</summary>
public sealed class SiteParameter
{
    [JsonConstructor]
    internal SiteParameter()
    {
    }

    /// <summary>What it is called.</summary>
    public required string Name { get; init; }

    /// <summary>Whether it has to be given.</summary>
    public required bool Required { get; init; }

    /// <summary>Its JSON Schema.</summary>
    public required JsonObject Schema { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(SiteParameter),
        (nameof(Name), Name),
        (nameof(Required), Required),
        (nameof(Schema), Schema));
}
