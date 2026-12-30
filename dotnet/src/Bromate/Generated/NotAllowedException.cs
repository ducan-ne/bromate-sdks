// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>You see the browser, and may not do this with it.</summary>
public sealed class NotAllowedException : ApiException
{
    internal NotAllowedException(ErrorAnswer answer, BrowserAccess needs) : base(answer)
    {
        Needs = needs;
    }

    /// <summary>The access it takes.</summary>
    public BrowserAccess Needs { get; }
}
