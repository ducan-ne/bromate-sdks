// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>
/// A call with the same <c>CallKey</c> was made before, and did what it was to do. Nothing was done this time.
/// </summary>
public sealed class AlreadyCalledException : ApiException
{
    internal AlreadyCalledException(ErrorAnswer answer) : base(answer)
    {
    }
}
