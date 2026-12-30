// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>There is no such download in this session, or it isn’t over yet.</summary>
public sealed class DownloadNotFoundException : ApiException
{
    internal DownloadNotFoundException(ErrorAnswer answer, string id) : base(answer)
    {
        Id = id;
    }

    /// <summary>The download’s id.</summary>
    public string Id { get; }
}
