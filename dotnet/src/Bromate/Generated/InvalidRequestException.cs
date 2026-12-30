// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>Something in the request is missing or wrong. <c>Message</c> says what.</summary>
public sealed class InvalidRequestException : ApiException
{
    internal InvalidRequestException(ErrorAnswer answer) : base(answer)
    {
    }
}
