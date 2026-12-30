// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What <see cref="Handoff.Status"/> can be. A value this version doesn't know yet is kept as it is.</summary>
/// <param name="Value">What the API calls it.</param>
[JsonConverter(typeof(ApiValueConverter<HandoffStatus>))]
public readonly record struct HandoffStatus(string Value) : IApiValue<HandoffStatus>
{
    /// <summary><c>waiting</c></summary>
    public static HandoffStatus Waiting { get; } = new("waiting");

    /// <summary><c>done</c></summary>
    public static HandoffStatus Done { get; } = new("done");

    /// <summary><c>declined</c></summary>
    public static HandoffStatus Declined { get; } = new("declined");

    /// <summary><c>expired</c></summary>
    public static HandoffStatus Expired { get; } = new("expired");

    /// <summary>What the API calls it.</summary>
    public override string ToString() => Value;

    static HandoffStatus IApiValue<HandoffStatus>.Of(string value) => new(value);
}
