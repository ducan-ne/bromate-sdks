// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>This key may not do that on the site.</summary>
public sealed class SiteNotAllowedException : ApiException
{
    internal SiteNotAllowedException(ErrorAnswer answer, string site, SiteLevel needs) : base(answer)
    {
        Site = site;
        Needs = needs;
    }

    /// <summary>What the site is called here.</summary>
    public string Site { get; }

    /// <summary>
    /// What the key would have to be allowed there: to <c>Read</c>, to <c>Change</c> what only the user sees, or
    /// to <c>Send</c> something to others.
    /// </summary>
    public SiteLevel Needs { get; }
}
