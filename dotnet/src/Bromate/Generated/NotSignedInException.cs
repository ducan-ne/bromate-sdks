// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>Nobody is signed in to the site in this browser.</summary>
public sealed class NotSignedInException : ApiException
{
    internal NotSignedInException(ErrorAnswer answer, string site, string url) : base(answer)
    {
        Site = site;
        Url = url;
    }

    /// <summary>What the site is called here.</summary>
    public string Site { get; }

    /// <summary>Where to sign in, in this browser.</summary>
    public string Url { get; }
}
