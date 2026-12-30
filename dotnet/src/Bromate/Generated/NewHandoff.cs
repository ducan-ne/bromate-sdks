// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>What a person is asked to do.</summary>
public sealed class NewHandoff
{
    /// <summary>
    /// What is to be done, for the person who reads it, such as “Sign in to your bank”. It has up to 1,000
    /// characters.
    /// </summary>
    public required string Message { get; init; }
}
