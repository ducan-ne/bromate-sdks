// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What <see cref="Browser.Shared"/> can be. A value this version doesn't know yet is kept as it is.</summary>
/// <param name="Value">What the API calls it.</param>
[JsonConverter(typeof(ApiValueConverter<BrowserShared>))]
public readonly record struct BrowserShared(string Value) : IApiValue<BrowserShared>
{
    /// <summary><c>view</c></summary>
    public static BrowserShared View { get; } = new("view");

    /// <summary><c>control</c></summary>
    public static BrowserShared Control { get; } = new("control");

    /// <summary>What the API calls it.</summary>
    public override string ToString() => Value;

    static BrowserShared IApiValue<BrowserShared>.Of(string value) => new(value);
}
