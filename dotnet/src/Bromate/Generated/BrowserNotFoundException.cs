// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>There is no such browser, or you don’t see it.</summary>
public sealed class BrowserNotFoundException : ApiException
{
    internal BrowserNotFoundException(ErrorAnswer answer, string id) : base(answer)
    {
        Id = id;
    }

    /// <summary>The browser’s id.</summary>
    public string Id { get; }
}
