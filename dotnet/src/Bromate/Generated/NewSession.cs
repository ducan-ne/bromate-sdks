// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>Which browser to work in, and what for.</summary>
public sealed class NewSession
{
    /// <summary>The browser to work in.</summary>
    public required string BrowserId { get; init; }

    /// <summary>What it is for, in up to 100 characters. The members of the workspace see it.</summary>
    public string? Title { get; init; }
}
