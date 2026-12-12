using System.Security.Cryptography;

namespace ShortlinkAgent.Links;

public sealed class CodeGenerator : ICodeGenerator
{
    public string Generate()
    {
        string code;
        do
        {
            code = RandomNumberGenerator.GetString(CodeRules.Alphabet, CodeRules.Length);
        }
        while (!CodeRules.IsAllowed(code));

        return code;
    }
}
