// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>
/// A program’s time in a browser, with the tabs it opened. It is over when it is ended, and ten minutes after
/// the program disconnected or an agent’s last script in it.
/// </summary>
public sealed class Session : IAsyncDisposable
{
    private Connection _connection = null!;

    [JsonConstructor]
    internal Session()
    {
    }

    /// <summary>The session’s id.</summary>
    public required string Id { get; init; }

    /// <summary>The browser it is in.</summary>
    public required string BrowserId { get; init; }

    /// <summary>What it is for, which the members of the workspace see.</summary>
    public required string Title { get; init; }

    /// <summary>Whether a program is connected to it now.</summary>
    public required bool Connected { get; init; }

    /// <summary>When it was started.</summary>
    public required DateTimeOffset CreatedAt { get; init; }

    /// <summary>
    /// What to connect to with <c>ConnectOverCDPAsync()</c> of Playwright, or <c>ConnectAsync()</c> of Puppeteer.
    /// Whoever has it can use the browser until the session is over, so keep it to yourself.
    /// </summary>
    public required string CdpUrl { get; init; }

    /// <summary>The page where members of the workspace watch the session, and take over.</summary>
    public required string ViewerUrl { get; init; }

    /// <summary>The files a program gets from pages: an invoice, an export, a picture.</summary>
    public SessionDownloads Downloads => new(_connection, Id);

    /// <summary>
    /// The files that an agent’s scripts work on in the session. A program puts some there before, and gets what
    /// came of it after.
    /// </summary>
    public SessionFiles Files => new(_connection, Id);

    /// <summary>What a program needs a person for: a login, a captcha, a decision.</summary>
    public SessionHandoffs Handoffs => new(_connection, Id);

    /// <summary>
    /// The rows of CSV and TSV files, among the files of the session or in <c>/workspace</c>. The first row of a
    /// file has the names of its columns.
    /// </summary>
    public SessionTables Tables => new(_connection, Id);

    /// <summary>End a session.</summary>
    /// <remarks>Closes the tabs it opened, and disconnects the program.</remarks>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    public Task EndAsync(CancellationToken cancellationToken = default) =>
        new Sessions(_connection).EndAsync(Id, cancellationToken);

    /// <summary>Calls <see cref="EndAsync"/> at the end of the block. Being too late is no error.</summary>
    public ValueTask DisposeAsync() => Connection.UnlessGoneAsync(EndAsync());

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(Session),
        (nameof(Id), Id),
        (nameof(BrowserId), BrowserId),
        (nameof(Title), Title),
        (nameof(Connected), Connected),
        (nameof(CreatedAt), CreatedAt),
        (nameof(CdpUrl), "..."),
        (nameof(ViewerUrl), ViewerUrl));

    // An answer doesn’t say who asked, nor what it is in.
    internal Session In(Connection connection)
    {
        _connection = connection;
        return this;
    }
}
