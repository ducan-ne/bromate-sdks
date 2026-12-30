// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What <see cref="Browser.Access"/> can be. A value this version doesn't know yet is kept as it is.</summary>
/// <param name="Value">What the API calls it.</param>
[JsonConverter(typeof(ApiValueConverter<BrowserAccess>))]
public readonly record struct BrowserAccess(string Value) : IApiValue<BrowserAccess>
{
    /// <summary><c>view</c></summary>
    public static BrowserAccess View { get; } = new("view");

    /// <summary><c>control</c></summary>
    public static BrowserAccess Control { get; } = new("control");

    /// <summary><c>manage</c></summary>
    public static BrowserAccess Manage { get; } = new("manage");

    /// <summary>What the API calls it.</summary>
    public override string ToString() => Value;

    static BrowserAccess IApiValue<BrowserAccess>.Of(string value) => new(value);
}
