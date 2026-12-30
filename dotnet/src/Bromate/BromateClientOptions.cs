namespace Bromate;

/// <summary>What a <see cref="BromateClient"/> does differently.</summary>
public sealed class BromateClientOptions
{
    /// <summary>
    /// A key, from “Who has access” in Bromate. <c>BROMATE_API_KEY</c> in the environment by default.
    /// </summary>
    public string? ApiKey { get; init; }

    /// <summary>
    /// Where the API is. <c>BROMATE_BASE_URL</c> in the environment by default, and else https://api.bromate.co.
    /// </summary>
    public string? BaseUrl { get; init; }

    /// <summary>
    /// How long one try of a request may take. By default ten minutes for the content of files and for functions of
    /// sites, and a minute for everything else.
    /// </summary>
    public TimeSpan? Timeout { get; init; }

    /// <summary>How often a request that failed is sent again when that may help. Twice by default.</summary>
    public int MaxRetries { get; init; } = 2;

    /// <summary>Sent with every request.</summary>
    public IDictionary<string, string> Headers { get; } = new Dictionary<string, string>();

    /// <summary>
    /// What sends the requests, for a proxy or certificates of your own, or from an <c>IHttpClientFactory</c>. It stays
    /// yours: the client doesn't dispose of it. Its own <see cref="HttpClient.Timeout"/> counts too, if that is shorter,
    /// and is 100 seconds if you don't change it.
    /// </summary>
    public HttpClient? HttpClient { get; init; }
}
