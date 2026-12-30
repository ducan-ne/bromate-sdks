// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>A file of a session.</summary>
public sealed class SessionFile
{
    [JsonConstructor]
    internal SessionFile()
    {
    }

    /// <summary>Where it is, such as <c>/prices/shoes.csv</c>.</summary>
    public required string Path { get; init; }

    /// <summary>How many bytes it has.</summary>
    public required long Size { get; init; }

    /// <summary>When it was last written.</summary>
    public required DateTimeOffset ChangedAt { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(SessionFile),
        (nameof(Path), Path),
        (nameof(Size), Size),
        (nameof(ChangedAt), ChangedAt));
}
