using System.Globalization;

namespace Bromate;

internal static class Printed
{
    /// <summary>An object as a record prints itself.</summary>
    public static string Of(string name, params (string Name, object? Value)[] fields) =>
        $"{name} {{ {string.Join(", ", fields.Select(field => $"{field.Name} = {Text(field.Value)}"))} }}";

    private static string? Text(object? value) => value switch
    {
        DateTimeOffset time => time.ToString("O", CultureInfo.InvariantCulture),
        IReadOnlyList<object> list => $"[{string.Join(", ", list)}]",
        _ => value?.ToString(),
    };
}
