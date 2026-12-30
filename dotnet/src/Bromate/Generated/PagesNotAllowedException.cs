// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>This key only calls functions of sites, and doesn’t work in pages.</summary>
public sealed class PagesNotAllowedException : ApiException
{
    internal PagesNotAllowedException(ErrorAnswer answer) : base(answer)
    {
    }
}
