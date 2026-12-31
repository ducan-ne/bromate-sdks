// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What <see cref="SiteDescription.Access"/> can be. A value this version doesn't know yet is kept as it is.</summary>
/// <param name="Value">What the API calls it.</param>
[JsonConverter(typeof(ApiValueConverter<SiteAccess>))]
public readonly record struct SiteAccess(string Value) : IApiValue<SiteAccess>
{
    /// <summary><c>none</c></summary>
    public static SiteAccess None { get; } = new("none");

    /// <summary><c>read</c></summary>
    public static SiteAccess Read { get; } = new("read");

    /// <summary><c>change</c></summary>
    public static SiteAccess Change { get; } = new("change");

    /// <summary><c>ask</c></summary>
    public static SiteAccess Ask { get; } = new("ask");

    /// <summary><c>send</c></summary>
    public static SiteAccess Send { get; } = new("send");

    /// <summary>What the API calls it.</summary>
    public override string ToString() => Value;

    static SiteAccess IApiValue<SiteAccess>.Of(string value) => new(value);
}
