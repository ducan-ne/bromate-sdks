// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>The browser couldn’t read the page. <c>Reason</c> says why.</summary>
public sealed class PageNotReadException : ApiException
{
    internal PageNotReadException(ErrorAnswer answer, PageNotReadReason reason) : base(answer)
    {
        Reason = reason;
    }

    /// <summary>
    /// <c>Unreachable</c>: the browser didn’t get to the site. <c>Timeout</c>: the page, or what to wait for,
    /// didn’t come in time. <c>NotAPage</c>: it is a file, such as a PDF. <c>TooLarge</c>: there is more than fits
    /// into an answer. <c>Stopped</c>: a person stopped it, or the browser went offline.
    /// </summary>
    public PageNotReadReason Reason { get; }
}
