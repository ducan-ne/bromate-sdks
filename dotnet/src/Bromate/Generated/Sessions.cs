// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json;

namespace Bromate;

/// <summary>A session is a program’s time in a browser. What it does there goes over <c>CdpUrl</c>.</summary>
public sealed class Sessions
{
    private readonly Connection _connection;

    internal Sessions(Connection connection) => _connection = connection;

    /// <summary>The files a program gets from pages: an invoice, an export, a picture.</summary>
    public SessionsDownloads Downloads => new(_connection);

    /// <summary>
    /// The files that an agent’s scripts work on in the session. A program puts some there before, and gets what
    /// came of it after.
    /// </summary>
    public SessionsFiles Files => new(_connection);

    /// <summary>What a program needs a person for: a login, a captcha, a decision.</summary>
    public SessionsHandoffs Handoffs => new(_connection);

    /// <summary>
    /// The rows of CSV and TSV files, among the files of the session or in <c>/workspace</c>. The first row of a
    /// file has the names of its columns.
    /// </summary>
    public SessionsTables Tables => new(_connection);

    /// <summary>Start a session.</summary>
    /// <remarks>
    /// Starts working in a browser. Connect to the <c>CdpUrl</c> of the session, and open pages there.
    /// </remarks>
    /// <param name="newSession">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="NotAllowedException">You see the browser, and may not do this with it.</exception>
    /// <exception cref="BrowserNotFoundException">There is no such browser, or you don’t see it.</exception>
    /// <exception cref="BrowserIsPrivateException">
    /// The browser is private, so only devices that were let in at the browser can work in it.
    /// </exception>
    /// <exception cref="BrowserOfflineException">The browser isn’t connected to Bromate now.</exception>
    /// <exception cref="TooManySessionsException">This key has as many sessions open as it may.</exception>
    public async Task<Session> CreateAsync(NewSession newSession, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(newSession);
        var request = new Request(HttpMethod.Post, $"/v1/sessions")
        {
            Body = JsonSerializer.SerializeToUtf8Bytes(newSession, ApiJson.Default.NewSession),
        };
        var answer = await _connection.SendAsync(request, ApiJson.Default.Session, cancellationToken).ConfigureAwait(false);
        return answer.In(_connection);
    }

    /// <summary>List sessions.</summary>
    /// <remarks>The sessions this key started that aren’t over.</remarks>
    /// <param name="cancellationToken">Cancels the call.</param>
    public async Task<Page<Session>> ListAsync(CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/sessions");
        var answer = await _connection.SendAsync(request, ApiJson.Default.ListedSession, cancellationToken).ConfigureAwait(false);
        return new(answer.Data.Select(each => each.In(_connection)));
    }

    /// <summary>Get a session.</summary>
    /// <remarks>Where to connect to it, and whether a program is there now.</remarks>
    /// <param name="id">The session’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    public async Task<Session> GetAsync(string id, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/sessions/{id}");
        var answer = await _connection.SendAsync(request, ApiJson.Default.Session, cancellationToken).ConfigureAwait(false);
        return answer.In(_connection);
    }

    /// <summary>End a session.</summary>
    /// <remarks>Closes the tabs it opened, and disconnects the program.</remarks>
    /// <param name="id">The session’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    public async Task EndAsync(string id, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Delete, $"/v1/sessions/{id}");
        await _connection.SendAsync(request, cancellationToken).ConfigureAwait(false);
    }
}
