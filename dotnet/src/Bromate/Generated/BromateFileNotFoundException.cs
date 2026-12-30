// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>There is no such file in this session.</summary>
public sealed class BromateFileNotFoundException : ApiException
{
    internal BromateFileNotFoundException(ErrorAnswer answer, string path) : base(answer)
    {
        Path = path;
    }

    /// <summary>Where the file is, such as <c>/prices/shoes.csv</c>.</summary>
    public string Path { get; }
}
