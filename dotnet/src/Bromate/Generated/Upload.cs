// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>Where to put a file, in parts.</summary>
public sealed class Upload
{
    [JsonConstructor]
    internal Upload()
    {
    }

    /// <summary>How many bytes of the file to put at each address. The last one gets the rest.</summary>
    public required long PartSize { get; init; }

    /// <summary>One address for each part, in order. They work for an hour.</summary>
    public required IReadOnlyList<string> Urls { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(Upload),
        (nameof(PartSize), PartSize),
        (nameof(Urls), "..."));
}
