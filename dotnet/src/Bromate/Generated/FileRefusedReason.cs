// Made from the public API of Bromate. What is changed here is lost the next time.

using System.Text.Json.Serialization;

namespace Bromate;

/// <summary>What <see cref="FileRefusedException.Reason"/> can be. A value this version doesn't know yet is kept as it is.</summary>
/// <param name="Value">What the API calls it.</param>
[JsonConverter(typeof(ApiValueConverter<FileRefusedReason>))]
public readonly record struct FileRefusedReason(string Value) : IApiValue<FileRefusedReason>
{
    /// <summary><c>is_folder</c></summary>
    public static FileRefusedReason IsFolder { get; } = new("is_folder");

    /// <summary><c>not_in_folder</c></summary>
    public static FileRefusedReason NotInFolder { get; } = new("not_in_folder");

    /// <summary><c>bad_path</c></summary>
    public static FileRefusedReason BadPath { get; } = new("bad_path");

    /// <summary><c>too_large</c></summary>
    public static FileRefusedReason TooLarge { get; } = new("too_large");

    /// <summary><c>no_room</c></summary>
    public static FileRefusedReason NoRoom { get; } = new("no_room");

    /// <summary><c>read_only</c></summary>
    public static FileRefusedReason ReadOnly { get; } = new("read_only");

    /// <summary><c>not_allowed</c></summary>
    public static FileRefusedReason NotAllowed { get; } = new("not_allowed");

    /// <summary><c>no_table</c></summary>
    public static FileRefusedReason NoTable { get; } = new("no_table");

    /// <summary><c>column_twice</c></summary>
    public static FileRefusedReason ColumnTwice { get; } = new("column_twice");

    /// <summary><c>busy</c></summary>
    public static FileRefusedReason Busy { get; } = new("busy");

    /// <summary>What the API calls it.</summary>
    public override string ToString() => Value;

    static FileRefusedReason IApiValue<FileRefusedReason>.Of(string value) => new(value);
}
