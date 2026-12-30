// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>Nothing was asked with this id in this session.</summary>
public sealed class HandoffNotFoundException : ApiException
{
    internal HandoffNotFoundException(ErrorAnswer answer, string id) : base(answer)
    {
        Id = id;
    }

    /// <summary>The handoff’s id.</summary>
    public string Id { get; }
}
