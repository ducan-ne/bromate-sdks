using System.Collections.ObjectModel;

namespace Bromate;

/// <summary>What a list answers with.</summary>
/// <typeparam name="T">What is in it.</typeparam>
public sealed class Page<T> : ReadOnlyCollection<T>
{
    internal Page(IEnumerable<T> items) : base([.. items])
    {
    }
}

/// <summary>A list as the API sends it. JSON has no fields for what is a collection itself.</summary>
internal sealed class Listed<T>
{
    public required IReadOnlyList<T> Data { get; init; }
}
