// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>
/// The rows of CSV and TSV files, among the files of the session or in <c>/workspace</c>. The first row of a
/// file has the names of its columns.
/// </summary>
public sealed class SessionTables
{
    private readonly Connection _connection;
    private readonly string _sessionId;

    internal SessionTables(Connection connection, string sessionId)
    {
        _connection = connection;
        _sessionId = sessionId;
    }

    /// <summary>Add rows.</summary>
    /// <remarks>
    /// Adds rows to the end of a CSV or TSV file, and makes the file if there is none. A column that is new goes
    /// behind the others. What others write at the same time isn’t lost.
    /// </remarks>
    /// <param name="newRows">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task<ChangedRows> AppendAsync(NewRows newRows, CancellationToken cancellationToken = default) =>
        new SessionsTables(_connection).AppendAsync(_sessionId, newRows, cancellationToken);

    /// <summary>Find rows.</summary>
    /// <remarks>
    /// Answers with the rows of a CSV or TSV file, or only with those that have the values you ask for, up to
    /// 10,000. For all of a longer table, read the file.
    /// </remarks>
    /// <param name="askedRows">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="BromateFileNotFoundException">There is no such file in this session.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task<FoundRows> RowsAsync(AskedRows askedRows, CancellationToken cancellationToken = default) =>
        new SessionsTables(_connection).RowsAsync(_sessionId, askedRows, cancellationToken);

    /// <summary>Change or add rows.</summary>
    /// <remarks>
    /// Changes the rows that have the same values in the <c>Key</c> columns, and adds those that aren’t there.
    /// Columns you leave out stay as they are. Doing it twice adds nothing twice.
    /// </remarks>
    /// <param name="upsertedRows">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="FileRefusedException">This can’t be done with the file. <c>Reason</c> says why.</exception>
    public Task<ChangedRows> UpsertAsync(
        UpsertedRows upsertedRows,
        CancellationToken cancellationToken = default) =>
        new SessionsTables(_connection).UpsertAsync(_sessionId, upsertedRows, cancellationToken);
}
