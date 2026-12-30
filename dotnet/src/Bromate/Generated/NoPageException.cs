// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>No program is connected to the session, or it has no page open.</summary>
public sealed class NoPageException : ApiException
{
    internal NoPageException(ErrorAnswer answer, string id) : base(answer)
    {
        Id = id;
    }

    /// <summary>The session’s id.</summary>
    public string Id { get; }
}
