// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json;

namespace Bromate;

/// <summary>
/// Functions that are built in for the sites you are signed in to, such as <c>gmail.list</c>.
/// </summary>
public sealed class Sites
{
    private readonly Connection _connection;

    internal Sites(Connection connection) => _connection = connection;

    /// <summary>List sites.</summary>
    /// <remarks>The sites that functions are built in for, with what this key may do on each.</remarks>
    /// <param name="cancellationToken">Cancels the call.</param>
    public async Task<Page<Site>> ListAsync(CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/sites");
        var answer = await _connection.SendAsync(request, ApiJson.Default.ListedSite, cancellationToken).ConfigureAwait(false);
        return new(answer.Data);
    }

    /// <summary>Get a site.</summary>
    /// <remarks>
    /// A site with its functions: what each does, and the JSON Schemas of what it takes and of what it answers
    /// with.
    /// </remarks>
    /// <param name="site">What the site is called here.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SiteFunctionNotFoundException">
    /// There is no such site, or it has no such function. <c>Message</c> has the names there are.
    /// </exception>
    public async Task<SiteDescription> GetAsync(string site, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/sites/{site}");
        var answer = await _connection.SendAsync(request, ApiJson.Default.SiteDescription, cancellationToken).ConfigureAwait(false);
        return answer;
    }

    /// <summary>Call a function of a site.</summary>
    /// <remarks>
    /// Does one thing on a site as the person who uses the browser, with their login there, and answers with what
    /// came of it. The browser asks the site as the site’s own pages do. It needs no session first.
    /// </remarks>
    /// <param name="site">What the site is called here.</param>
    /// <param name="name">What the function of the site is called.</param>
    /// <param name="newSiteCall">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="WrongArgumentsException">
    /// The function doesn’t take what is in <c>Args</c>. <c>Message</c> says why.
    /// </exception>
    /// <exception cref="NotAllowedException">You see the browser, and may not do this with it.</exception>
    /// <exception cref="SiteNotAllowedException">This key may not do that on the site.</exception>
    /// <exception cref="SiteFunctionNotFoundException">
    /// There is no such site, or it has no such function. <c>Message</c> has the names there are.
    /// </exception>
    /// <exception cref="BrowserNotFoundException">There is no such browser, or you don’t see it.</exception>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="BrowserNeededException">
    /// No browser was given, and there isn’t exactly one online that this key may use.
    /// </exception>
    /// <exception cref="BrowserIsPrivateException">
    /// The browser is private, so only devices that were let in at the browser can work in it.
    /// </exception>
    /// <exception cref="BrowserOfflineException">The browser isn’t connected to Bromate now.</exception>
    /// <exception cref="SessionInUseException">A program is connected to the session over CDP.</exception>
    /// <exception cref="NotSignedInException">Nobody is signed in to the site in this browser.</exception>
    /// <exception cref="CallStoppedException">
    /// A person stopped it or works there now, it took too long, or the browser went away. Nothing was sent or
    /// changed.
    /// </exception>
    /// <exception cref="AlreadyCalledException">
    /// A call with the same <c>CallKey</c> was made before, and did what it was to do. Nothing was done this time.
    /// </exception>
    /// <exception cref="MaybeSentException">
    /// It isn’t known whether the site did it. Don’t send this again before you looked, or it may be done twice.
    /// </exception>
    /// <exception cref="NeedsConfirmationException">
    /// It would send something, and this key has to ask a person first. Nothing was sent. After a yes, send the
    /// same again with <c>Confirmed</c>.
    /// </exception>
    /// <exception cref="TooManySessionsException">This key has as many sessions open as it may.</exception>
    /// <exception cref="SiteFailedException">
    /// The site refused, or answered with something else than expected.
    /// </exception>
    public async Task<SiteAnswer> CallAsync(
        string site,
        string name,
        NewSiteCall newSiteCall,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(newSiteCall);
        var request = new Request(HttpMethod.Post, $"/v1/sites/{site}/{name}")
        {
            Body = JsonSerializer.SerializeToUtf8Bytes(newSiteCall, ApiJson.Default.NewSiteCall),
            TakesMinutes = true,
        };
        var answer = await _connection.SendAsync(request, ApiJson.Default.SiteAnswer, cancellationToken).ConfigureAwait(false);
        return answer;
    }
}
