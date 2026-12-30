// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What came of a change to a table.</summary>
public sealed class ChangedRows
{
    [JsonConstructor]
    internal ChangedRows()
    {
    }

    /// <summary>How many rows are new.</summary>
    public required long Added { get; init; }

    /// <summary>How many rows were there and are different now.</summary>
    public required long Updated { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(ChangedRows),
        (nameof(Added), Added),
        (nameof(Updated), Updated));
}
