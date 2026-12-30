// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Nodes;

namespace Bromate;

/// <summary>Which rows of a table to answer with.</summary>
public sealed class AskedRows
{
    /// <summary>Where the CSV or TSV file is, such as <c>/workspace/prices.csv</c>.</summary>
    public required string Path { get; init; }

    /// <summary>Only rows that have all of these values, by the names of their columns.</summary>
    public JsonObject? Where { get; init; }

    /// <summary>How many rows to answer with at most. 10,000 by default, which is the most.</summary>
    public long? Limit { get; init; }
}
