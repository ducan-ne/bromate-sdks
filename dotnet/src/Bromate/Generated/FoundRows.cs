// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>Rows of a table.</summary>
public sealed class FoundRows
{
    [JsonConstructor]
    internal FoundRows()
    {
    }

    /// <summary>
    /// The rows in the order of the file, each with its values by the names of their columns. All are texts, as
    /// they are in the file.
    /// </summary>
    public required IReadOnlyList<IReadOnlyDictionary<string, string>> Rows { get; init; }

    /// <summary>Whether the table has more rows like these.</summary>
    public required bool More { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(FoundRows),
        (nameof(Rows), Rows),
        (nameof(More), More));
}
