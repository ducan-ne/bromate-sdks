// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What <see cref="SiteNotAllowedException.Needs"/> can be. A value this version doesn't know yet is kept as it is.</summary>
/// <param name="Value">What the API calls it.</param>
[JsonConverter(typeof(ApiValueConverter<SiteLevel>))]
public readonly record struct SiteLevel(string Value) : IApiValue<SiteLevel>
{
    /// <summary><c>read</c></summary>
    public static SiteLevel Read { get; } = new("read");

    /// <summary><c>change</c></summary>
    public static SiteLevel Change { get; } = new("change");

    /// <summary><c>send</c></summary>
    public static SiteLevel Send { get; } = new("send");

    /// <summary>What the API calls it.</summary>
    public override string ToString() => Value;

    static SiteLevel IApiValue<SiteLevel>.Of(string value) => new(value);
}
