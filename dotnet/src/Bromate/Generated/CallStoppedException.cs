// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>
/// A person stopped it or works there now, it took too long, or the browser went away. Nothing was sent or
/// changed.
/// </summary>
public sealed class CallStoppedException : ApiException
{
    internal CallStoppedException(ErrorAnswer answer) : base(answer)
    {
    }
}
