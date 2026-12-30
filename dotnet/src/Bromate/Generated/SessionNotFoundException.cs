// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>The session is over, or another key opened it.</summary>
public sealed class SessionNotFoundException : ApiException
{
    internal SessionNotFoundException(ErrorAnswer answer, string id) : base(answer)
    {
        Id = id;
    }

    /// <summary>The session’s id.</summary>
    public string Id { get; }
}
