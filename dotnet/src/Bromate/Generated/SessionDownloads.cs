// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>The files a program gets from pages: an invoice, an export, a picture.</summary>
public sealed class SessionDownloads
{
    private readonly Connection _connection;
    private readonly string _sessionId;

    internal SessionDownloads(Connection connection, string sessionId)
    {
        _connection = connection;
        _sessionId = sessionId;
    }

    /// <summary>List downloads.</summary>
    /// <remarks>
    /// The files that pages of the session downloaded, newest first. A download is there once Bromate has its
    /// file, or it is clear that there won’t be one.
    /// </remarks>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    public Task<Page<Download>> ListAsync(CancellationToken cancellationToken = default) =>
        new SessionsDownloads(_connection).ListAsync(_sessionId, cancellationToken);

    /// <summary>Get a download.</summary>
    /// <remarks>Whether there is a file, and where to get it.</remarks>
    /// <param name="id">The download’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="DownloadNotFoundException">
    /// There is no such download in this session, or it isn’t over yet.
    /// </exception>
    public Task<Download> GetAsync(string id, CancellationToken cancellationToken = default) =>
        new SessionsDownloads(_connection).GetAsync(_sessionId, id, cancellationToken);
}
