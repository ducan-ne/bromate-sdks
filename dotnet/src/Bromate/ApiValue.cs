using System.Text.Json;
using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>One of some texts, of which the API may get more. An enum would break on those, or forget what they were.</summary>
internal interface IApiValue<TSelf> where TSelf : struct, IApiValue<TSelf>
{
    string Value { get; }

    static abstract TSelf Of(string value);
}

internal sealed class ApiValueConverter<T> : JsonConverter<T> where T : struct, IApiValue<T>
{
    public override T Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options) =>
        reader.TokenType == JsonTokenType.String ? T.Of(reader.GetString()!) : throw new JsonException();

    public override void Write(Utf8JsonWriter writer, T value, JsonSerializerOptions options) =>
        writer.WriteStringValue(value.Value);
}
