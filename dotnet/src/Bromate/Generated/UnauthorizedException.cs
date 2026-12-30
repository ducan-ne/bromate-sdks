// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>The key is missing or wrong, or it was removed.</summary>
public sealed class UnauthorizedException : ApiException
{
    internal UnauthorizedException(ErrorAnswer answer) : base(answer)
    {
    }
}
