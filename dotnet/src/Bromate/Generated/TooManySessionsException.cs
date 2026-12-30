// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>This key has as many sessions open as it may.</summary>
public sealed class TooManySessionsException : ApiException
{
    internal TooManySessionsException(ErrorAnswer answer, long limit) : base(answer)
    {
        Limit = limit;
    }

    /// <summary>How many it may have open at a time.</summary>
    public long Limit { get; }
}
