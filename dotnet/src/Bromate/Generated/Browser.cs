// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>A browser that is connected to Bromate.</summary>
public sealed class Browser
{
    private Connection _connection = null!;

    [JsonConstructor]
    internal Browser()
    {
    }

    /// <summary>The browser’s id.</summary>
    public required string Id { get; init; }

    /// <summary>The member whose browser it is.</summary>
    public required string OwnerId { get; init; }

    /// <summary>What its owner calls it, such as “Work laptop”.</summary>
    public required string Name { get; init; }

    /// <summary>
    /// What the other members of the workspace may do with it. <see langword="null"/> keeps it to its owner.
    /// </summary>
    public required BrowserShared? Shared { get; init; }

    /// <summary>Whether it is connected to Bromate now.</summary>
    public required bool Online { get; init; }

    /// <summary>
    /// Whether it is private: only devices that were let in at the browser see it and work in it. Its owner
    /// switches that in the extension.
    /// </summary>
    public required bool Private { get; init; }

    /// <summary>When it was connected to Bromate first.</summary>
    public required DateTimeOffset CreatedAt { get; init; }

    /// <summary>When something about it changed last, such as its name or whether it is online.</summary>
    public required DateTimeOffset UpdatedAt { get; init; }

    /// <summary>
    /// What you may do with it: <c>View</c> is to look, <c>Control</c> to work in it too, and <c>Manage</c> to
    /// rename, share and remove it as well.
    /// </summary>
    public required BrowserAccess Access { get; init; }

    /// <summary>Rename or share a browser.</summary>
    /// <remarks>Changes what is given, and leaves the rest. It takes <c>Manage</c> access.</remarks>
    /// <param name="browserUpdate">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="NotAllowedException">You see the browser, and may not do this with it.</exception>
    /// <exception cref="BrowserNotFoundException">There is no such browser, or you don’t see it.</exception>
    public Task<Browser> UpdateAsync(BrowserUpdate browserUpdate, CancellationToken cancellationToken = default) =>
        new Browsers(_connection).UpdateAsync(Id, browserUpdate, cancellationToken);

    /// <summary>Remove a browser.</summary>
    /// <remarks>
    /// Disconnects it from Bromate. The browser itself stays as it is, and its owner can connect it again. It
    /// takes <c>Manage</c> access.
    /// </remarks>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="NotAllowedException">You see the browser, and may not do this with it.</exception>
    /// <exception cref="BrowserNotFoundException">There is no such browser, or you don’t see it.</exception>
    public Task RemoveAsync(CancellationToken cancellationToken = default) =>
        new Browsers(_connection).RemoveAsync(Id, cancellationToken);

    /// <summary>What it says, for logs.</summary>
    public override string ToString() => Printed.Of(
        nameof(Browser),
        (nameof(Id), Id),
        (nameof(OwnerId), OwnerId),
        (nameof(Name), Name),
        (nameof(Shared), Shared),
        (nameof(Online), Online),
        (nameof(Private), Private),
        (nameof(CreatedAt), CreatedAt),
        (nameof(UpdatedAt), UpdatedAt),
        (nameof(Access), Access));

    // An answer doesn’t say who asked, nor what it is in.
    internal Browser In(Connection connection)
    {
        _connection = connection;
        return this;
    }
}
