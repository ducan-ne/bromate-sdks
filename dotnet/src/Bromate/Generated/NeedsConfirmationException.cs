// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>
/// It would send something, and this key has to ask a person first. Nothing was sent. After a yes, send the
/// same again with <c>Confirmed</c>.
/// </summary>
public sealed class NeedsConfirmationException : ApiException
{
    internal NeedsConfirmationException(ErrorAnswer answer) : base(answer)
    {
    }
}
