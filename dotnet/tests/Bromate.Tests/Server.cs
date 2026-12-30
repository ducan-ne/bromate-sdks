using System.Net;
using System.Text;

namespace Bromate.Tests;

/// <summary>Bromate as it answers: with each reply in turn. It is an error to ask for more.</summary>
internal sealed class Server(params Func<CancellationToken, Task<HttpResponseMessage>>[] replies) : HttpMessageHandler
{
    public const string BrowserJson = """
        {"id":"browser-1","ownerId":"user-1","name":"Work laptop","shared":null,"online":true,"private":false,"access":"manage",
         "createdAt":"2026-12-24T09:00:00.000Z","updatedAt":"2026-12-24T09:00:00.000Z"}
        """;

    public const string SessionJson = """
        {"id":"session-1","browserId":"browser-1","title":"Checking prices","connected":false,
         "createdAt":"2026-12-24T09:00:00.000Z","cdpUrl":"wss://api.test/v1/sessions/session-1/cdp?token=1",
         "viewerUrl":"https://test/browsers/browser-1"}
        """;

    private readonly Queue<Func<CancellationToken, Task<HttpResponseMessage>>> _left = new(replies);

    public List<string> Calls { get; } = [];

    public List<string?> Bodies { get; } = [];

    /// <summary>The same as they came.</summary>
    public List<byte[]> Sent { get; } = [];

    public List<HttpRequestMessage> Requests { get; } = [];

    /// <summary>How long the client waited each time, which takes no time here.</summary>
    public List<double> Waited { get; } = [];

    /// <summary>How long each request may take.</summary>
    public List<TimeSpan> Limits { get; } = [];

    public BromateClient Client(int maxRetries = 2, TimeSpan? timeout = null) => new(
        new()
        {
            ApiKey = "bromate_test",
            BaseUrl = "https://api.test/",
            MaxRetries = maxRetries,
            Timeout = timeout,
            Headers = { ["x-program"] = "prices" },
            HttpClient = new(this),
        },
        (time, cancellationToken) =>
        {
            Waited.Add(time.TotalSeconds);
            cancellationToken.ThrowIfCancellationRequested();
            return Task.CompletedTask;
        },
        new Clock(Limits));

    /// <summary>One that goes as it should, and says what it is to measure.</summary>
    private sealed class Clock(List<TimeSpan> limits) : TimeProvider
    {
        public override ITimer CreateTimer(TimerCallback callback, object? state, TimeSpan dueTime, TimeSpan period)
        {
            limits.Add(dueTime);
            return base.CreateTimer(callback, state, dueTime, period);
        }
    }

    public static Func<CancellationToken, Task<HttpResponseMessage>> Answer(
        string body, int status = 200, string? retryAfter = null) => _ =>
    {
        var response = new HttpResponseMessage((HttpStatusCode)status)
        {
            Content = new StringContent(body, Encoding.UTF8, "application/json"),
        };
        if (retryAfter is not null) response.Headers.Add("retry-after", retryAfter);
        return Task.FromResult(response);
    };

    /// <summary>What the API says where the parts of a file are put.</summary>
    public static Func<CancellationToken, Task<HttpResponseMessage>> Text(string text, int status) =>
        _ => Task.FromResult(new HttpResponseMessage((HttpStatusCode)status) { Content = new StringContent(text) });

    public static Func<CancellationToken, Task<HttpResponseMessage>> Bytes(byte[] body) =>
        _ => Task.FromResult(new HttpResponseMessage { Content = new ByteArrayContent(body) });

    public static Func<CancellationToken, Task<HttpResponseMessage>> Nothing() => Answer("", 204);

    public static Func<CancellationToken, Task<HttpResponseMessage>> Down() =>
        Answer("""{"message":"Try later"}""", 503);

    public static Func<CancellationToken, Task<HttpResponseMessage>> Lost() =>
        _ => throw new HttpRequestException("The connection was lost");

    public static Func<CancellationToken, Task<HttpResponseMessage>> Never() => async cancellationToken =>
    {
        await Task.Delay(Timeout.Infinite, cancellationToken);
        throw new InvalidOperationException();
    };

    public static Func<CancellationToken, Task<HttpResponseMessage>> SessionNotFound() =>
        Answer("""{"_tag":"SessionNotFound","id":"session-1","message":"It is over."}""", 404);

    public static Func<CancellationToken, Task<HttpResponseMessage>> Handoff(string status, string reason = "null") =>
        Answer($$"""{"id":"handoff-1","status":"{{status}}","reason":{{reason}}}""");

    protected override async Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request, CancellationToken cancellationToken)
    {
        Requests.Add(request);
        Calls.Add($"{request.Method} {request.RequestUri!.PathAndQuery}");
        Bodies.Add(request.Content is null ? null : await request.Content.ReadAsStringAsync(cancellationToken));
        Sent.Add(request.Content is null ? [] : await request.Content.ReadAsByteArrayAsync(cancellationToken));
        return await _left.Dequeue()(cancellationToken);
    }
}
