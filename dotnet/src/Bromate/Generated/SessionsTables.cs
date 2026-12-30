// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json;

namespace Bromate;

/// <summary>
/// The rows of CSV and TSV files, among the files of the session or in <c>/workspace</c>. The first row of a
/// file has the names of its columns.
/// </summary>
public sealed class SessionsTables
{
    private readonly Connection _connection;

    internal SessionsTables(Connection connection) => _connection = connection;

    /// <summary>Add rows.</summary>
    /// <remarks>
    /// Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A column that is new goes
    /// behind the others. What others write at the same time isn’t lost.
    /// </remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="newRows">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public async Task<ChangedRows> AppendAsync(
        string sessionId,
        NewRows newRows,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(newRows);
        var request = new Request(HttpMethod.Post, $"/v1/sessions/{sessionId}/tables/rows")
        {
            Body = JsonSerializer.SerializeToUtf8Bytes(newRows, ApiJson.Default.NewRows),
        };
        var answer = await _connection.SendAsync(request, ApiJson.Default.ChangedRows, cancellationToken).ConfigureAwait(false);
        return answer;
    }

    /// <summary>Find rows.</summary>
    /// <remarks>
    /// Answers with the rows of a CSV or TSV file, or only with those that have the values you ask for, up to
    /// 10,000. For all of a longer table, read the file.
    /// </remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="askedRows">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="BromateFileNotFoundException">There is no such file in this session.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public async Task<FoundRows> RowsAsync(
        string sessionId,
        AskedRows askedRows,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(askedRows);
        var request = new Request(HttpMethod.Post, $"/v1/sessions/{sessionId}/tables/query")
        {
            Body = JsonSerializer.SerializeToUtf8Bytes(askedRows, ApiJson.Default.AskedRows),
            CanRepeat = true,
        };
        var answer = await _connection.SendAsync(request, ApiJson.Default.FoundRows, cancellationToken).ConfigureAwait(false);
        return answer;
    }

    /// <summary>Change or add rows.</summary>
    /// <remarks>
    /// Changes the rows that have the same values in the <c>Key</c> columns, and adds those that aren’t there.
    /// Columns you leave out stay as they are. Doing it twice adds nothing twice.
    /// </remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="upsertedRows">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public async Task<ChangedRows> UpsertAsync(
        string sessionId,
        UpsertedRows upsertedRows,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(upsertedRows);
        var request = new Request(HttpMethod.Put, $"/v1/sessions/{sessionId}/tables/rows")
        {
            Body = JsonSerializer.SerializeToUtf8Bytes(upsertedRows, ApiJson.Default.UpsertedRows),
        };
        var answer = await _connection.SendAsync(request, ApiJson.Default.ChangedRows, cancellationToken).ConfigureAwait(false);
        return answer;
    }
}
