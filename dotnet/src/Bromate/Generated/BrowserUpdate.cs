// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What to change about a browser.</summary>
public sealed class BrowserUpdate
{
    /// <summary>What to call it, in up to 100 characters.</summary>
    public string? Name { get; init; }

    /// <summary>
    /// What the other members of the workspace may do with it. <see langword="null"/> keeps it to its owner.
    /// </summary>
    [JsonConverter(typeof(OptionalConverter<BrowserShared?>))]
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)]
    public Optional<BrowserShared?> Shared { get; init; }
}
