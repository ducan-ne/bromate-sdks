// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>No browser was given, and there isn’t exactly one online that this key may use.</summary>
public sealed class BrowserNeededException : ApiException
{
    internal BrowserNeededException(ErrorAnswer answer) : base(answer)
    {
    }
}
