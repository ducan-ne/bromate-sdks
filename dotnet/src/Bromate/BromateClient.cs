namespace Bromate;

public sealed partial class BromateClient : IDisposable
{
    private readonly Connection _connection;
    private readonly HttpClient? _ownHttp;

    /// <summary>Makes a client. One is enough for a whole program, and for all of its threads.</summary>
    /// <exception cref="BromateException">There is no API key.</exception>
    public BromateClient(BromateClientOptions? options = null) : this(options ?? new(), Task.Delay, TimeProvider.System)
    {
    }

    internal BromateClient(
        BromateClientOptions options, Func<TimeSpan, CancellationToken, Task> delay, TimeProvider clock)
    {
        var apiKey = Given(options.ApiKey, "BROMATE_API_KEY") ?? throw new BromateException(
            "There is no API key. Make one under “Who has access” in Bromate, and give it as `ApiKey` or in BROMATE_API_KEY.");
        var baseUrl = (Given(options.BaseUrl, "BROMATE_BASE_URL") ?? DefaultBaseUrl).TrimEnd('/');
        // Connections are renewed, as the address of the API may change while a program runs.
        _ownHttp = options.HttpClient is null
            ? new HttpClient(new SocketsHttpHandler { PooledConnectionLifetime = TimeSpan.FromMinutes(5) })
            {
                Timeout = Timeout.InfiniteTimeSpan,
            }
            : null;
        _connection = new(options.HttpClient ?? _ownHttp!, apiKey, baseUrl, options, delay, clock);
    }

    /// <summary>Closes its connections to Bromate. An <see cref="HttpClient"/> you gave it stays open.</summary>
    public void Dispose() => _ownHttp?.Dispose();

    private static string? Given(string? option, string variable)
    {
        var value = string.IsNullOrEmpty(option) ? Environment.GetEnvironmentVariable(variable) : option;
        return string.IsNullOrEmpty(value) ? null : value;
    }
}
