// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Nodes;

namespace Bromate;

/// <summary>What a table is to have in it.</summary>
public sealed class UpsertedRows
{
    /// <summary>Where the CSV or TSV file is, such as <c>/workspace/prices.csv</c>.</summary>
    public required string Path { get; init; }

    /// <summary>The columns by which a row is known. Every row needs a value for each of them.</summary>
    public required IReadOnlyList<string> Key { get; init; }

    /// <summary>
    /// The rows, each with its values by the names of their columns: a text, a number, a yes or no, or null for
    /// nothing. Up to 10,000 at once.
    /// </summary>
    public required IReadOnlyList<JsonObject> Rows { get; init; }
}
