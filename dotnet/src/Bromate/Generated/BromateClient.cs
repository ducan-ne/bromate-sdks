// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json;

namespace Bromate;

/// <summary>Work in the browsers of the people in your workspace, from your own programs.</summary>
public sealed partial class BromateClient
{
    private const string DefaultBaseUrl = "https://api.bromate.co";

    /// <summary>How many bytes one request takes. More of them go in parts.</summary>
    internal const long LargestRequest = 25_000_000;

    /// <summary>The browsers of the people in your workspace, with their logins.</summary>
    public Browsers Browsers => new(_connection);

    /// <summary>A session is a program’s time in a browser. What it does there goes over <c>CdpUrl</c>.</summary>
    public Sessions Sessions => new(_connection);

    /// <summary>
    /// Functions that are built in for the sites you are signed in to, such as <c>gmail.list</c>.
    /// </summary>
    public Sites Sites => new(_connection);

    /// <summary>Read a page.</summary>
    /// <remarks>
    /// Opens the page in a tab of its own, reads it as the person sees it who uses the browser, with their logins,
    /// and closes the tab. While it goes on it counts as one of the key’s sessions.
    /// </remarks>
    /// <param name="newScrape">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="NotAllowedException">You see the browser, and may not do this with it.</exception>
    /// <exception cref="PagesNotAllowedException">
    /// This key only calls functions of sites, and doesn’t work in pages.
    /// </exception>
    /// <exception cref="BrowserNotFoundException">There is no such browser, or you don’t see it.</exception>
    /// <exception cref="BrowserNeededException">
    /// No browser was given, and there isn’t exactly one online that this key may use.
    /// </exception>
    /// <exception cref="BrowserIsPrivateException">
    /// The browser is private, so only devices that were let in at the browser can work in it.
    /// </exception>
    /// <exception cref="BrowserOfflineException">The browser isn’t connected to Bromate now.</exception>
    /// <exception cref="PageNotReadException">
    /// The browser couldn’t read the page. <c>Reason</c> says why.
    /// </exception>
    /// <exception cref="TooManySessionsException">This key has as many sessions open as it may.</exception>
    public async Task<ScrapedPage> ScrapeAsync(NewScrape newScrape, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(newScrape);
        var request = new Request(HttpMethod.Post, $"/v1/scrape")
        {
            Body = JsonSerializer.SerializeToUtf8Bytes(newScrape, ApiJson.Default.NewScrape),
        };
        var answer = await _connection.SendAsync(request, ApiJson.Default.ScrapedPage, cancellationToken).ConfigureAwait(false);
        return answer;
    }
}
