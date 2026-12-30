// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json;

namespace Bromate;

/// <summary>The browsers of the people in your workspace, with their logins.</summary>
public sealed class Browsers
{
    private readonly Connection _connection;

    internal Browsers(Connection connection) => _connection = connection;

    /// <summary>List browsers.</summary>
    /// <remarks>The browsers this key may use, whether they are online or not.</remarks>
    /// <param name="cancellationToken">Cancels the call.</param>
    public async Task<Page<Browser>> ListAsync(CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/browsers");
        var answer = await _connection.SendAsync(request, ApiJson.Default.ListedBrowser, cancellationToken).ConfigureAwait(false);
        return new(answer.Data.Select(each => each.In(_connection)));
    }

    /// <summary>Get a browser.</summary>
    /// <remarks>What it is called, whether it is online, and what you may do with it.</remarks>
    /// <param name="id">The browser’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="BrowserNotFoundException">There is no such browser, or you don’t see it.</exception>
    public async Task<Browser> GetAsync(string id, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Get, $"/v1/browsers/{id}");
        var answer = await _connection.SendAsync(request, ApiJson.Default.Browser, cancellationToken).ConfigureAwait(false);
        return answer.In(_connection);
    }

    /// <summary>Rename or share a browser.</summary>
    /// <remarks>Changes what is given, and leaves the rest. It takes <c>Manage</c> access.</remarks>
    /// <param name="id">The browser’s id.</param>
    /// <param name="browserUpdate">What the request says.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="NotAllowedException">You see the browser, and may not do this with it.</exception>
    /// <exception cref="BrowserNotFoundException">There is no such browser, or you don’t see it.</exception>
    public async Task<Browser> UpdateAsync(
        string id,
        BrowserUpdate browserUpdate,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(browserUpdate);
        var request = new Request(HttpMethod.Patch, $"/v1/browsers/{id}")
        {
            Body = JsonSerializer.SerializeToUtf8Bytes(browserUpdate, ApiJson.Default.BrowserUpdate),
        };
        var answer = await _connection.SendAsync(request, ApiJson.Default.Browser, cancellationToken).ConfigureAwait(false);
        return answer.In(_connection);
    }

    /// <summary>Remove a browser.</summary>
    /// <remarks>
    /// Disconnects it from Bromate. The browser itself stays as it is, and its owner can connect it again. It
    /// takes <c>Manage</c> access.
    /// </remarks>
    /// <param name="id">The browser’s id.</param>
    /// <param name="cancellationToken">Cancels the call.</param>
    /// <exception cref="NotAllowedException">You see the browser, and may not do this with it.</exception>
    /// <exception cref="BrowserNotFoundException">There is no such browser, or you don’t see it.</exception>
    public async Task RemoveAsync(string id, CancellationToken cancellationToken = default)
    {
        var request = new Request(HttpMethod.Delete, $"/v1/browsers/{id}");
        await _connection.SendAsync(request, cancellationToken).ConfigureAwait(false);
    }
}
