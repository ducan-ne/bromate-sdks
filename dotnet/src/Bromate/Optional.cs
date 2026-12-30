using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.Json.Serialization.Metadata;

namespace Bromate;

/// <summary>
/// A field where leaving it out and <see langword="null"/> say different things. Give it a value as it is, or
/// <see langword="null"/>. What isn't set isn't sent.
/// </summary>
/// <typeparam name="T">What it can be.</typeparam>
public readonly record struct Optional<T>
{
    private Optional(T value)
    {
        IsGiven = true;
        Value = value;
    }

    /// <summary>Whether it is set, if only to <see langword="null"/>.</summary>
    public bool IsGiven { get; }

    /// <summary>What it is set to.</summary>
    public T? Value { get; }

    /// <summary>Sets it.</summary>
    /// <param name="value">What it is.</param>
    public static implicit operator Optional<T>(T value) => new(value);
}

/// <summary>Writes the value. What isn't given is left out by the property's <see cref="JsonIgnoreAttribute"/>.</summary>
internal sealed class OptionalConverter<T> : JsonConverter<Optional<T>>
{
    public override Optional<T> Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options) =>
        throw new NotSupportedException("It is only sent.");

    public override void Write(Utf8JsonWriter writer, Optional<T> optional, JsonSerializerOptions options) =>
        JsonSerializer.Serialize(writer, optional.Value, (JsonTypeInfo<T?>)options.GetTypeInfo(typeof(T)));
}
