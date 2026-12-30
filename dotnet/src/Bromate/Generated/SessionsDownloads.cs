// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>The files a program gets from pages: an invoice, an export, a picture.</summary>
public sealed class SessionsDownloads
{
    private readonly Connection _connection;

    internal SessionsDownloads(Connection connection) => _connection = connection;

    /// <summary>List downloads.</summary>
    /// <remarks>
    /// The files that pages of the session downloaded, newest first. A download is there once Bromate has its
    /// file, or it is clear that there won’t be one.
    /// </remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    public async Task<Page<Download>> ListAsync(string sessionId, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/sessions/{sessionId}/downloads");
        var answer = await _connection.SendAsync(request, ApiJson.Default.ListedDownload, cancellationToken).ConfigureAwait(false);
        return new(answer.Data);
    }

    /// <summary>Get a download.</summary>
    /// <remarks>Whether there is a file, and where to get it.</remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="id">The download’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="DownloadNotFoundException">
    /// There is no such download in this session, or it isn’t over yet.
    /// </exception>
    public async Task<Download> GetAsync(string sessionId, string id, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/sessions/{sessionId}/downloads/{id}");
        var answer = await _connection.SendAsync(request, ApiJson.Default.Download, cancellationToken).ConfigureAwait(false);
        return answer;
    }
}
