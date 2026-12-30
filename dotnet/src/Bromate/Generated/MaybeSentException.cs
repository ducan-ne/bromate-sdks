// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>
/// It isn’t known whether the site did it. Don’t send this again before you looked, or it may be done twice.
/// </summary>
public sealed class MaybeSentException : ApiException
{
    internal MaybeSentException(ErrorAnswer answer) : base(answer)
    {
    }
}
