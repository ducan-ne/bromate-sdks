using System.Net;
using System.Net.Http.Headers;

namespace Bromate;

/// <summary>Bromate answered with an error. Those it documents have classes of their own.</summary>
public class ApiException : BromateException
{
    internal ApiException(ErrorAnswer answer)
        : base(answer.Message ?? $"Bromate answered with status {(int)answer.StatusCode}.")
    {
        StatusCode = answer.StatusCode;
        Body = answer.Body;
        Headers = answer.Headers;
    }

    /// <summary>The status of the answer, such as 404.</summary>
    public HttpStatusCode StatusCode { get; }

    /// <summary>What the answer said, as it came: JSON, if it was the API that answered.</summary>
    public string Body { get; }

    /// <summary>The headers of the answer.</summary>
    public HttpResponseHeaders Headers { get; }
}
