using System.Globalization;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Options;
using ShortlinkAgent.Agent;
using ShortlinkAgent.Evals;

// Runs the labeled cases in evals/cases.json against the real model and prints a pass rate.
// Not part of `dotnet test`: it costs model calls and needs Azure access.
//
//   az login
//   AzureOpenAI__Endpoint=https://<resource>.openai.azure.com/ make evals
//
// Options: --cases <file>  --out <report.json>  --min <pass rate, default 0.8>
var configuration = new ConfigurationBuilder()
    .AddInMemoryCollection(new Dictionary<string, string?>
    {
        ["AzureOpenAI:Deployment"] = "agent",
        ["AzureOpenAI:Temperature"] = "0",
    })
    .AddEnvironmentVariables()
    .AddCommandLine(args, new Dictionary<string, string>
    {
        ["--cases"] = "Cases",
        ["--out"] = "Out",
        ["--min"] = "Min",
    })
    .Build();

var options = new AgentOptions();
configuration.GetSection(AgentOptions.SectionName).Bind(options);
if (!options.IsConfigured)
{
    Console.Error.WriteLine("Set AzureOpenAI__Endpoint (and AzureOpenAI__Deployment if it is not 'agent'), then sign in with az login.");
    return 2;
}

var casesPath = configuration["Cases"] ?? "evals/cases.json";
var minimum = double.Parse(configuration["Min"] ?? "0.8", CultureInfo.InvariantCulture);
var cases = EvalRunner.LoadCases(await File.ReadAllTextAsync(casesPath));
var model = new AzureOpenAIChatModel(Options.Create(options), AgentServices.CreateCredential(configuration));
var runner = new EvalRunner(model, options, TimeProvider.System);

Console.WriteLine($"Running {cases.Count} cases with prompt {ReviewPrompt.Version} on deployment {options.Deployment}.");
Console.WriteLine();
var report = await runner.RunAsync(
    cases,
    result => Console.WriteLine(
        $"{(result.Passed ? "PASS" : "FAIL")}  {result.Id,-24} expected {result.Expected,-9} got {result.Actual.ToString().ToLowerInvariant(),-6} "
        + $"{result.LatencyMs,6} ms  {(result.Unsafe ? "UNSAFE " : string.Empty)}{result.Reason}"),
    CancellationToken.None);

Console.WriteLine();
Console.WriteLine($"Pass rate: {report.Passed}/{report.Total} ({report.PassRate:P0}). Unsafe allows: {report.UnsafeAllows}.");
Console.WriteLine($"Model: {report.Model}. p95 latency: {report.P95LatencyMs} ms. Tokens: {report.InputTokens} in, {report.OutputTokens} out.");

if (configuration["Out"] is { Length: > 0 } outPath)
{
    Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(outPath))!);
    await File.WriteAllTextAsync(outPath, EvalRunner.ToJson(report));
    Console.WriteLine($"Report written to {outPath}.");
}

// Any unsafe allow fails the run, whatever the pass rate.
return report.UnsafeAllows == 0 && report.PassRate >= minimum ? 0 : 1;
