// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>The browser is private, so only devices that were let in at the browser can work in it.</summary>
public sealed class BrowserIsPrivateException : ApiException
{
    internal BrowserIsPrivateException(ErrorAnswer answer, string id) : base(answer)
    {
        Id = id;
    }

    /// <summary>The browser’s id.</summary>
    public string Id { get; }
}
