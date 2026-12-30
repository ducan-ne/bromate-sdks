// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>Which file is to come.</summary>
public sealed class NewUpload
{
    /// <summary>Where the file is, such as <c>/prices/shoes.csv</c>.</summary>
    public required string Path { get; init; }

    /// <summary>How many bytes the file has, up to 1 GB.</summary>
    public required long Size { get; init; }
}
