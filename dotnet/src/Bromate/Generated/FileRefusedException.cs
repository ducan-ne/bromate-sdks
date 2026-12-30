// Made from the public API of Bromate. What is changed here is lost the next time.

namespace Bromate;

/// <summary>This can’t be done with the file. <c>Reason</c> says why.</summary>
public sealed class FileRefusedException : ApiException
{
    internal FileRefusedException(ErrorAnswer answer, string path, FileRefusedReason reason) : base(answer)
    {
        Path = path;
        Reason = reason;
    }

    /// <summary>Where the file is, such as <c>/prices/shoes.csv</c>.</summary>
    public string Path { get; }

    /// <summary>
    /// <c>IsFolder</c>: there is a folder at this path. <c>NotInFolder</c>: a part of the path is a file.
    /// <c>BadPath</c>: no file can have this path. <c>TooLarge</c>: a file has 1 GB at most, and one that is
    /// written in one request 25 MB. A table has 10 MB at most, unless rows are only added. <c>NoRoom</c>: the
    /// session has 5 GB of files. <c>ReadOnly</c>: what pages downloaded can’t be changed. <c>NotAllowed</c>: this
    /// key may not use the files of the workspace, which are in <c>/workspace</c>. <c>NoTable</c>: the name of a
    /// table ends with <c>.csv</c> or <c>.tsv</c>, and it is in UTF-8. <c>ColumnTwice</c>: two columns of the
    /// table have the same name. <c>Busy</c>: others keep changing the file. Nothing was written, so try again.
    /// </summary>
    public FileRefusedReason Reason { get; }
}
