// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json;

namespace Bromate;

/// <summary>What a program needs a person for: a login, a captcha, a decision.</summary>
public sealed class SessionsHandoffs
{
    private readonly Connection _connection;

    internal SessionsHandoffs(Connection connection) => _connection = connection;

    /// <summary>Ask a person for help.</summary>
    /// <remarks>
    /// Asks the members of the workspace to do something in the page the program used last. Stay connected, and
    /// wait for the answer. A session has one handoff at a time: another one ends the one before.
    /// </remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="newHandoff">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="NoPageException">
    /// No program is connected to the session, or it has no page open.
    /// </exception>
    public async Task<Handoff> CreateAsync(
        string sessionId,
        NewHandoff newHandoff,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(newHandoff);
        var request = new Request(HttpMethod.Post, $"/v1/sessions/{sessionId}/handoffs")
        {
            Body = JsonSerializer.SerializeToUtf8Bytes(newHandoff, ApiJson.Default.NewHandoff),
        };
        var answer = await _connection.SendAsync(request, ApiJson.Default.Handoff, cancellationToken).ConfigureAwait(false);
        return answer.In(_connection, sessionId);
    }

    /// <summary>Get a handoff.</summary>
    /// <remarks>What came of it so far.</remarks>
    /// <param name="sessionId">The session’s id.</param>
    /// <param name="id">The handoff’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="SessionNotFoundException">The session is over, or another key opened it.</exception>
    /// <exception cref="HandoffNotFoundException">Nothing was asked with this id in this session.</exception>
    public async Task<Handoff> GetAsync(string sessionId, string id, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/sessions/{sessionId}/handoffs/{id}");
        var answer = await _connection.SendAsync(request, ApiJson.Default.Handoff, cancellationToken).ConfigureAwait(false);
        return answer.In(_connection, sessionId);
    }
}
