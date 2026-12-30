// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>The browser isn’t connected to Bromate now.</summary>
public sealed class BrowserOfflineException : ApiException
{
    internal BrowserOfflineException(ErrorAnswer answer, string id) : base(answer)
    {
        Id = id;
    }

    /// <summary>The browser’s id.</summary>
    public string Id { get; }
}
