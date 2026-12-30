using System.Net;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization.Metadata;

namespace Bromate;

/// <summary>Sends requests, and sends them again.</summary>
internal sealed class Connection(
    HttpClient http,
    string apiKey,
    string baseUrl,
    BromateClientOptions options,
    Func<TimeSpan, CancellationToken, Task> delay,
    TimeProvider clock)
{
    private static readonly TimeSpan LongestDelay = TimeSpan.FromSeconds(8);

    /// <summary>A server that asks for more than this gets its error thrown instead.</summary>
    private static readonly TimeSpan LongestWait = TimeSpan.FromSeconds(60);

    private static readonly TimeSpan PollEvery = TimeSpan.FromSeconds(2);

    private readonly KeyValuePair<string, string>[] _headers = [.. options.Headers];

    /// <summary>Sends what is answered with nothing.</summary>
    public async Task SendAsync(Request request, CancellationToken cancellationToken)
    {
        var body = await BytesAsync(request, cancellationToken).ConfigureAwait(false);
        if (body.Length > 0) Read(() => JsonDocument.Parse(body)).Dispose();
    }

    public async Task<T> SendAsync<T>(Request request, JsonTypeInfo<T> type, CancellationToken cancellationToken)
        where T : class
    {
        var body = await BytesAsync(request, cancellationToken).ConfigureAwait(false);
        return Read(() => JsonSerializer.Deserialize(body, type));
    }

    /// <summary>
    /// Sends a file in one request, or in parts if it is too large for that: to where <paramref name="createUpload"/>
    /// says for its size.
    /// </summary>
    public async Task WriteAsync(
        Request request, Source source, Func<long, Task<Upload>> createUpload, CancellationToken cancellationToken)
    {
        Task SendPartAsync(Request to, long start, long length) => SendAsync(
            to with { File = () => source.Part(start, length), TakesMinutes = true }, cancellationToken);

        if (source.Size <= BromateClient.LargestRequest)
        {
            await SendPartAsync(request, 0, source.Size).ConfigureAwait(false);
            return;
        }
        var upload = await createUpload(source.Size).ConfigureAwait(false);
        for (var index = 0; index < upload.Urls.Count; index++)
        {
            var start = index * upload.PartSize;
            var part = new Request(request.Method, new Uri(upload.Urls[index]));
            await SendPartAsync(part, start, Math.Min(upload.PartSize, source.Size - start)).ConfigureAwait(false);
        }
    }

    /// <summary>Asks again until it is something else.</summary>
    public async Task<T> WaitWhileAsync<T>(
        Func<T, bool> isWaiting, Func<Task<T>> ask, CancellationToken cancellationToken)
    {
        while (true)
        {
            var value = await ask().ConfigureAwait(false);
            if (!isWaiting(value)) return value;
            await delay(PollEvery, cancellationToken).ConfigureAwait(false);
        }
    }

    /// <summary>For the end of a block: what is gone already needs no ending.</summary>
    public static async ValueTask UnlessGoneAsync(Task ending)
    {
        try
        {
            await ending.ConfigureAwait(false);
        }
        catch (ApiException error) when (error.StatusCode == HttpStatusCode.NotFound)
        {
        }
    }

    private T Read<T>(Func<T?> read) where T : class
    {
        try
        {
            return read() ?? throw new JsonException("It is null.");
        }
        catch (JsonException error)
        {
            throw new BromateException(
                $"{baseUrl} answered with something that isn't what was asked for. Is it Bromate's API?", error);
        }
    }

    /// <summary>Answers with what comes back as it is.</summary>
    public async Task<byte[]> BytesAsync(Request request, CancellationToken cancellationToken)
    {
        for (var retries = 0; ; retries++)
        {
            try
            {
                return await TryAsync(request, cancellationToken).ConfigureAwait(false);
            }
            catch (ApiException error) when (
                retries > 0 && request.Method == HttpMethod.Delete && error.StatusCode == HttpStatusCode.NotFound)
            {
                // The try before did it, and its answer was lost.
                return [];
            }
            catch (BromateException error) when (DelayAfter(request.CanRepeat, error, retries) is { } time)
            {
                await delay(time, cancellationToken).ConfigureAwait(false);
            }
        }
    }

    private async Task<byte[]> TryAsync(Request request, CancellationToken cancellationToken)
    {
        using var message = MessageOf(request);
        using var late = new CancellationTokenSource(
            options.Timeout ?? TimeSpan.FromMinutes(request.TakesMinutes ? 10 : 1), clock);
        using var over = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, late.Token);
        try
        {
            using var response = await http.SendAsync(message, over.Token).ConfigureAwait(false);
            var body = await response.Content.ReadAsByteArrayAsync(over.Token).ConfigureAwait(false);
            if (response.IsSuccessStatusCode) return body;
            throw ApiErrors.Of(new(
                response.StatusCode, Encoding.UTF8.GetString(body), response.Headers, response.Content.Headers.ContentType));
        }
        catch (OperationCanceledException error)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw new BromateTimeoutException("Bromate didn't answer in time.", error);
        }
        catch (HttpRequestException error)
        {
            throw new BromateConnectionException($"Bromate can't be reached at {baseUrl}.", error);
        }
    }

    private HttpRequestMessage MessageOf(Request request)
    {
        var message = new HttpRequestMessage(
            request.Method, request.IsSigned ? request.Address : baseUrl + request.Address);
        message.Headers.Accept.Add(new("application/json"));
        message.Headers.Accept.Add(new("application/octet-stream"));
        message.Headers.Authorization = new("Bearer", apiKey);
        foreach (var (name, value) in _headers)
        {
            message.Headers.Remove(name);
            message.Headers.Add(name, value);
        }
        if (request.IsSigned) message.Headers.Authorization = null;
        if (request.Body is { } body)
        {
            message.Content = new ReadOnlyMemoryContent(body);
            message.Content.Headers.ContentType = new("application/json");
        }
        if (request.File is { } file)
        {
            message.Content = file();
            message.Content.Headers.ContentType = new("application/octet-stream");
        }
        return message;
    }

    /// <summary>How long to wait before the next try, if there is to be one.</summary>
    private TimeSpan? DelayAfter(bool canRepeat, BromateException error, int retries)
    {
        if (retries >= options.MaxRetries || !MayHelp(canRepeat, error)) return null;
        if (error is ApiException { Headers.RetryAfter.Delta: { } asked }) return asked <= LongestWait ? asked : null;
        // Longer each time, and not the same for all who wait.
        var seconds = Math.Min(LongestDelay.TotalSeconds, 0.5 * Math.Pow(2, retries));
        return TimeSpan.FromSeconds(seconds * (0.75 + (Random.Shared.NextDouble() / 4)));
    }

    /// <summary>One that makes something may have made it, unless Bromate says it didn't even look.</summary>
    private static bool MayHelp(bool canRepeat, BromateException error) => error switch
    {
        ApiException { StatusCode: HttpStatusCode.TooManyRequests } => true,
        BromateConnectionException or ApiException { StatusCode: >= HttpStatusCode.InternalServerError } =>
            canRepeat,
        _ => false,
    };
}
