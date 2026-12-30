// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json;

namespace Bromate;

/// <summary>
/// The files that an agent’s scripts work on in the session. A program puts some there before, and gets what
/// came of it after.
/// </summary>
public sealed class SessionsFiles
{
    private readonly Connection _connection;

    internal SessionsFiles(Connection connection) => _connection = connection;

    /// <summary>List files.</summary>
    /// <remarks>
    /// The files of the session, in all of its folders, up to 10,000. What pages downloaded is in the session’s
    /// downloads.
    /// </remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    public async Task<Page<SessionFile>> ListAsync(string sessionId, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/sessions/{sessionId}/files");
        var answer = await _connection.SendAsync(request, ApiJson.Default.ListedSessionFile, cancellationToken).ConfigureAwait(false);
        return new(answer.Data);
    }

    /// <summary>Read a file.</summary>
    /// <remarks>Answers with what is in the file.</remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="path">Where the file is, such as <c>/prices/shoes.csv</c>.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="BromateFileNotFoundException">There is no such file in this session.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public async Task<byte[]> ReadAsync(
        string sessionId,
        string path,
        CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/sessions/{sessionId}/files/content")
        {
            Query = [("path", path)],
            TakesMinutes = true,
        };
        return await _connection.BytesAsync(request, cancellationToken).ConfigureAwait(false);
    }

    /// <summary>Write a file.</summary>
    /// <remarks>
    /// Makes the file, with the folders it is in, or replaces what is in it. The file can have up to 1 GB: a large
    /// one is sent in parts.
    /// </remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="path">Where the file is, such as <c>/prices/shoes.csv</c>.</param>
    /// <param name="data">What is to be in it.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task WriteAsync(
        string sessionId,
        string path,
        ReadOnlyMemory<byte> data,
        CancellationToken cancellationToken = default) =>
        WriteAsync(sessionId, path, Source.Of(data), cancellationToken);

    /// <summary>Write a file.</summary>
    /// <remarks>
    /// Makes the file, with the folders it is in, or replaces what is in it. The file can have up to 1 GB: a large
    /// one is sent in parts.
    /// </remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="path">Where the file is, such as <c>/prices/shoes.csv</c>.</param>
    /// <param name="file">
    /// What is to be in it, such as from <c>File.OpenRead</c>. It is read while it is sent, all of it from its
    /// beginning, and stays open. It has to be one that can seek.
    /// </param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task WriteAsync(
        string sessionId,
        string path,
        Stream file,
        CancellationToken cancellationToken = default) =>
        WriteAsync(sessionId, path, Source.Of(file), cancellationToken);

    private async Task WriteAsync(string sessionId, string path, Source source, CancellationToken cancellationToken)
    {
        var request = new Request(HttpMethod.Put, $"/v1/sessions/{sessionId}/files/content")
        {
            Query = [("path", path)],
        };
        await _connection.WriteAsync(
            request,
            source,
            size => CreateUploadAsync(sessionId, new() { Path = path, Size = size }, cancellationToken),
            cancellationToken).ConfigureAwait(false);
    }

    /// <summary>Make an upload.</summary>
    /// <remarks>
    /// Answers with where to put a file of up to 1 GB, in parts. Send each part with <c>PUT</c>, in any order. The
    /// file is there once the last of them was answered. The addresses need no key, so you can give them to
    /// whoever has the file: a web page, or <c>curl -T</c>.
    /// </remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="newUpload">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public async Task<Upload> CreateUploadAsync(
        string sessionId,
        NewUpload newUpload,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(newUpload);
        var request = new Request(HttpMethod.Post, $"/v1/sessions/{sessionId}/files/uploads")
        {
            Body = JsonSerializer.SerializeToUtf8Bytes(newUpload, ApiJson.Default.NewUpload),
            CanRepeat = true,
        };
        var answer = await _connection.SendAsync(request, ApiJson.Default.Upload, cancellationToken).ConfigureAwait(false);
        return answer;
    }

    /// <summary>Delete a file.</summary>
    /// <remarks>Deletes the file, or a folder with all that is in it.</remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="path">Where the file is, such as <c>/prices/shoes.csv</c>.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="BromateFileNotFoundException">There is no such file in this session.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public async Task RemoveAsync(string sessionId, string path, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Delete, $"/v1/sessions/{sessionId}/files/content")
        {
            Query = [("path", path)],
        };
        await _connection.SendAsync(request, cancellationToken).ConfigureAwait(false);
    }
}
