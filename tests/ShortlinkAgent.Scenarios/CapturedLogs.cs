using System.Collections.Concurrent;
using Microsoft.Extensions.Logging;

namespace ShortlinkAgent.Scenarios;

/// <summary>
/// Keeps every log line the API writes, so a test can check what was and was not logged, and the CorrelationId
/// that was in scope when each line was written.
/// </summary>
public sealed class CapturedLogs : ILoggerProvider
{
    private readonly ConcurrentQueue<CapturedLine> _entries = new();
    private readonly AsyncLocal<string?> _correlationId = new();

    public IReadOnlyCollection<string> Lines => [.. _entries.Select(entry => entry.Message)];

    public IReadOnlyCollection<CapturedLine> Entries => _entries;

    public ILogger CreateLogger(string categoryName) => new Logger(this);

    public void Dispose()
    {
        // Nothing to release.
    }

    private sealed class Logger(CapturedLogs logs) : ILogger
    {
        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull
        {
            if (state is not IEnumerable<KeyValuePair<string, object>> values
                || values.FirstOrDefault(pair => pair.Key == "CorrelationId").Value is not string id)
            {
                return null;
            }

            var outer = logs._correlationId.Value;
            logs._correlationId.Value = id;
            return new Restore(() => logs._correlationId.Value = outer);
        }

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) =>
            logs._entries.Enqueue(new CapturedLine(formatter(state, exception), logs._correlationId.Value));
    }

    private sealed class Restore(Action restore) : IDisposable
    {
        public void Dispose() => restore();
    }
}

/// <summary>One captured log line and the CorrelationId in scope when it was written.</summary>
public sealed record CapturedLine(string Message, string? CorrelationId);
