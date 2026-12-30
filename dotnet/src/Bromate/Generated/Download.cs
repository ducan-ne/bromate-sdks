// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>A file that a page of a session downloaded.</summary>
public sealed class Download
{
    [JsonConstructor]
    internal Download()
    {
    }

    /// <summary>The download’s id. Chrome calls it the guid, in its events about the download.</summary>
    public required string Id { get; init; }

    /// <summary>What the site calls the file.</summary>
    public required string Filename { get; init; }

    /// <summary>How many bytes it has. <see langword="null"/> without a file.</summary>
    public required long? Size { get; init; }

    /// <summary>
    /// Where to get the file, without a key, for an hour. Get the download again for a new one.
    /// <see langword="null"/> without a file, and 30 days after it was downloaded.
    /// </summary>
    public required string? Url { get; init; }

    /// <summary>Why there is no file, for a person to read. <see langword="null"/> when there is one.</summary>
    public required string? Problem { get; init; }

    /// <summary>When it was downloaded.</summary>
    public required DateTimeOffset CreatedAt { get; init; }

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(Download),
        (nameof(Id), Id),
        (nameof(Filename), Filename),
        (nameof(Size), Size),
        (nameof(Url), "..."),
        (nameof(Problem), Problem),
        (nameof(CreatedAt), CreatedAt));
}
