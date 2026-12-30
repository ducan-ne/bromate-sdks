// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>A program is connected to the session over CDP.</summary>
public sealed class SessionInUseException : ApiException
{
    internal SessionInUseException(ErrorAnswer answer) : base(answer)
    {
    }
}
