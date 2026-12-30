using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;

namespace Bromate;

/// <summary>An answer that is an error. It may be anything, as others than the API can answer too.</summary>
internal sealed class ErrorAnswer(
    HttpStatusCode statusCode, string body, HttpResponseHeaders headers, MediaTypeHeaderValue? contentType)
{
    private readonly JsonElement _json = Parse(body);

    public HttpStatusCode StatusCode => statusCode;

    public string Body => body;

    public HttpResponseHeaders Headers => headers;

    /// <summary>
    /// What it says for people. Where the parts of a file are put, the API answers with a text. A page of something in
    /// between is none.
    /// </summary>
    public string? Message => contentType?.MediaType == "text/plain" ? body : Text("message");

    public string? Text(string name) =>
        _json.ValueKind == JsonValueKind.Object
        && _json.TryGetProperty(name, out var value)
        && value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;

    public long? Integer(string name) =>
        _json.ValueKind == JsonValueKind.Object
        && _json.TryGetProperty(name, out var value)
        && value.ValueKind == JsonValueKind.Number
        && value.TryGetInt64(out var number)
            ? number
            : null;

    private static JsonElement Parse(string body)
    {
        try
        {
            using var document = JsonDocument.Parse(body);
            return document.RootElement.Clone();
        }
        catch (JsonException)
        {
            return default;
        }
    }
}
