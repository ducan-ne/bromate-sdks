// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>The site refused, or answered with something else than expected.</summary>
public sealed class SiteFailedException : ApiException
{
    internal SiteFailedException(ErrorAnswer answer) : base(answer)
    {
    }
}
