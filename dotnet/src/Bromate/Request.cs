namespace Bromate;

/// <summary>What is asked of the API.</summary>
internal sealed record Request
{
    private readonly string _path;

    /// <summary>The ids in the path are escaped, and what is in the query.</summary>
    public Request(HttpMethod method, FormattableString path)
    {
        Method = method;
        CanRepeat = method != HttpMethod.Post;
        _path = string.Format(null, path.Format, Array.ConvertAll(path.GetArguments(), Escape));
    }

    /// <summary>A whole address that the API gave, which needs no key.</summary>
    public Request(HttpMethod method, Uri signed)
    {
        Method = method;
        IsSigned = true;
        CanRepeat = true;
        _path = signed.AbsoluteUri;
    }

    public HttpMethod Method { get; }

    public bool IsSigned { get; }

    public (string Name, string Value)[] Query { get; init; } = [];

    /// <summary>The path, and the query after it.</summary>
    public string Address => Query.Length == 0
        ? _path
        : $"{_path}?{string.Join('&', Query.Select(each => $"{each.Name}={Uri.EscapeDataString(each.Value)}"))}";

    /// <summary>What it says, as JSON.</summary>
    public ReadOnlyMemory<byte>? Body { get; init; }

    /// <summary>What it brings instead, made anew for each try.</summary>
    public Func<HttpContent>? File { get; init; }

    /// <summary>Whether it may take minutes until it is answered.</summary>
    public bool TakesMinutes { get; init; }

    /// <summary>Whether it does no harm when it is done twice.</summary>
    public bool CanRepeat { get; init; }

    /// <summary>An id that is empty, or goes up, would make it the path of something else.</summary>
    private static object Escape(object? id) => id is string text and not ("" or "." or "..")
        ? Uri.EscapeDataString(text)
        : throw new ArgumentException($"\"{id}\" is no id.");
}
