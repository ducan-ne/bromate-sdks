// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>Something a program needs a person for, in the page it is in.</summary>
public sealed class Handoff
{
    private Connection _connection = null!;
    private string _sessionId = null!;

    [JsonConstructor]
    internal Handoff()
    {
    }

    /// <summary>The handoff’s id.</summary>
    public required string Id { get; init; }

    /// <summary>
    /// <c>Waiting</c> until someone says that it is <c>Done</c>, or <c>Declined</c>. <c>Expired</c> when nobody
    /// did within ten minutes, or the program disconnected.
    /// </summary>
    public required HandoffStatus Status { get; init; }

    /// <summary>What the person said about it.</summary>
    public required string? Reason { get; init; }

    /// <summary>Waits while its <c>Status</c> is <c>Waiting</c>, and answers with it as it is then.</summary>
    /// <param name="cancellationToken">Cancels the waiting.</param>
    public Task<Handoff> WaitAsync(CancellationToken cancellationToken = default) =>
        Status != HandoffStatus.Waiting
            ? Task.FromResult(this)
            : _connection.WaitWhileAsync(
                each => each.Status == HandoffStatus.Waiting,
                () => new SessionsHandoffs(_connection).GetAsync(_sessionId, Id, cancellationToken),
                cancellationToken);

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(Handoff),
        (nameof(Id), Id),
        (nameof(Status), Status),
        (nameof(Reason), Reason));

    // An answer doesn’t say who asked, nor what it is in.
    internal Handoff In(Connection connection, string sessionId)
    {
        _connection = connection;
        _sessionId = sessionId;
        return this;
    }
}
