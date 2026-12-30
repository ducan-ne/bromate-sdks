// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>
/// There is no such site, or it has no such function. <c>Message</c> has the names there are.
/// </summary>
public sealed class SiteFunctionNotFoundException : ApiException
{
    internal SiteFunctionNotFoundException(ErrorAnswer answer) : base(answer)
    {
    }
}
