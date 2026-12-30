// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What <see cref="PageNotReadException.Reason"/> can be. A value this version doesn't know yet is kept as it is.</summary>
/// <param name="Value">What the API calls it.</param>
[JsonConverter(typeof(ApiValueConverter<PageNotReadReason>))]
public readonly record struct PageNotReadReason(string Value) : IApiValue<PageNotReadReason>
{
    /// <summary><c>unreachable</c></summary>
    public static PageNotReadReason Unreachable { get; } = new("unreachable");

    /// <summary><c>timeout</c></summary>
    public static PageNotReadReason Timeout { get; } = new("timeout");

    /// <summary><c>not_a_page</c></summary>
    public static PageNotReadReason NotAPage { get; } = new("not_a_page");

    /// <summary><c>too_large</c></summary>
    public static PageNotReadReason TooLarge { get; } = new("too_large");

    /// <summary><c>stopped</c></summary>
    public static PageNotReadReason Stopped { get; } = new("stopped");

    /// <summary>What the API calls it.</summary>
    public override string ToString() => Value;

    static PageNotReadReason IApiValue<PageNotReadReason>.Of(string value) => new(value);
}
