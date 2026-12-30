// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>
/// The files that an agent’s scripts work on in the session. A program puts some there before, and gets what
/// came of it after.
/// </summary>
public sealed class SessionFiles
{
    private readonly Connection _connection;
    private readonly string _sessionId;

    internal SessionFiles(Connection connection, string sessionId)
    {
        _connection = connection;
        _sessionId = sessionId;
    }

    /// <summary>List files.</summary>
    /// <remarks>
    /// The files of the session, in all of its folders, up to 10,000. What pages downloaded is in the session’s
    /// downloads.
    /// </remarks>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    public Task<Page<SessionFile>> ListAsync(CancellationToken cancellationToken = default) =>
        new SessionsFiles(_connection).ListAsync(_sessionId, cancellationToken);

    /// <summary>Read a file.</summary>
    /// <remarks>Answers with what is in the file.</remarks>
    /// <param name="path">Where the file is, such as <c>/prices/shoes.csv</c>.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="BromateFileNotFoundException">There is no such file in this session.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task<byte[]> ReadAsync(string path, CancellationToken cancellationToken = default) =>
        new SessionsFiles(_connection).ReadAsync(_sessionId, path, cancellationToken);

    /// <summary>Write a file.</summary>
    /// <remarks>
    /// Makes the file, with the folders it is in, or replaces what is in it. The file can have up to 1 GB: a large
    /// one is sent in parts.
    /// </remarks>
    /// <param name="path">Where the file is, such as <c>/prices/shoes.csv</c>.</param>
    /// <param name="data">What is to be in it.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task WriteAsync(string path, ReadOnlyMemory<byte> data, CancellationToken cancellationToken = default) =>
        new SessionsFiles(_connection).WriteAsync(_sessionId, path, data, cancellationToken);

    /// <summary>Write a file.</summary>
    /// <remarks>
    /// Makes the file, with the folders it is in, or replaces what is in it. The file can have up to 1 GB: a large
    /// one is sent in parts.
    /// </remarks>
    /// <param name="path">Where the file is, such as <c>/prices/shoes.csv</c>.</param>
    /// <param name="file">
    /// What is to be in it, such as from <c>File.OpenRead</c>. It is read while it is sent, all of it from its
    /// beginning, and stays open. It has to be one that can seek.
    /// </param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task WriteAsync(string path, Stream file, CancellationToken cancellationToken = default) =>
        new SessionsFiles(_connection).WriteAsync(_sessionId, path, file, cancellationToken);

    /// <summary>Make an upload.</summary>
    /// <remarks>
    /// Answers with where to put a file of up to 1 GB, in parts. Send each part with <c>PUT</c>, in any order. The
    /// file is there once the last of them was answered. The addresses need no key, so you can give them to
    /// whoever has the file: a web page, or <c>curl -T</c>.
    /// </remarks>
    /// <param name="newUpload">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task<Upload> CreateUploadAsync(NewUpload newUpload, CancellationToken cancellationToken = default) =>
        new SessionsFiles(_connection).CreateUploadAsync(_sessionId, newUpload, cancellationToken);

    /// <summary>Delete a file.</summary>
    /// <remarks>Deletes the file, or a folder with all that is in it.</remarks>
    /// <param name="path">Where the file is, such as <c>/prices/shoes.csv</c>.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="BromateFileNotFoundException">There is no such file in this session.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task RemoveAsync(string path, CancellationToken cancellationToken = default) =>
        new SessionsFiles(_connection).RemoveAsync(_sessionId, path, cancellationToken);
}
