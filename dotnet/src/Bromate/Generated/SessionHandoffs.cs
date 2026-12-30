// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>What a program needs a person for: a login, a captcha, a decision.</summary>
public sealed class SessionHandoffs
{
    private readonly Connection _connection;
    private readonly string _sessionId;

    internal SessionHandoffs(Connection connection, string sessionId)
    {
        _connection = connection;
        _sessionId = sessionId;
    }

    /// <summary>Ask a person for help.</summary>
    /// <remarks>
    /// Asks the members of the workspace to do something in the page the program used last. Stay connected, and
    /// wait for the answer. A session has one handoff at a time: another one ends the one before.
    /// </remarks>
    /// <param name="newHandoff">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="NoPageException">
    /// No program is connected to the session, or it has no page open.
    /// </exception>
    public Task<Handoff> CreateAsync(NewHandoff newHandoff, CancellationToken cancellationToken = default) =>
        new SessionsHandoffs(_connection).CreateAsync(_sessionId, newHandoff, cancellationToken);

    /// <summary>Get a handoff.</summary>
    /// <remarks>What came of it so far.</remarks>
    /// <param name="id">The handoff’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="HandoffNotFoundException">Nothing was asked with this id in this session.</exception>
    public Task<Handoff> GetAsync(string id, CancellationToken cancellationToken = default) =>
        new SessionsHandoffs(_connection).GetAsync(_sessionId, id, cancellationToken);
}
