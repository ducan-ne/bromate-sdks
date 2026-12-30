// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>The function doesn’t take what is in <c>Args</c>. <c>Message</c> says why.</summary>
public sealed class WrongArgumentsException : ApiException
{
    internal WrongArgumentsException(ErrorAnswer answer) : base(answer)
    {
    }
}
