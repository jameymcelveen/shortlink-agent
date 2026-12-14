using Microsoft.Extensions.Options;

namespace ShortlinkAgent.Api;

/// <summary>
/// Sends the API's log lines to a QikLog log link while debugging, with the browser's x-correlation-id on each one.
/// Off unless QikLog:Link is set. See docs/process/LIVE-LOGS.md.
/// </summary>
public static partial class LiveLogs
{
    /// <summary>Adds the QikLog logger when a link is set. The Logging:QikLog section chooses what it sends.</summary>
    public static WebApplicationBuilder AddLiveLogs(this WebApplicationBuilder builder)
    {
        var options = builder.Configuration.GetSection(QikLogOptions.SectionName).Get<QikLogOptions>() ?? new QikLogOptions();
        builder.Services.AddOptions<QikLogOptions>().BindConfiguration(QikLogOptions.SectionName);
        if (!options.IsOn)
        {
            return builder;
        }

        if (!QikLogOptions.IsLogLink(options.Link))
        {
            throw new InvalidOperationException("QikLog:Link must be a QikLog log link such as https://qiklog.com/l/examplelink, or empty.");
        }

        builder.Logging.AddQikLog(options.Link!);

        return builder;
    }

    /// <summary>
    /// When a link is set, puts the request's x-correlation-id in the log scope so every line it writes carries it.
    /// The ID comes from the browser, so it is only for finding lines, never for deciding anything.
    /// </summary>
    public static WebApplication UseLiveLogs(this WebApplication app)
    {
        var options = app.Services.GetRequiredService<IOptions<QikLogOptions>>().Value;
        if (!options.IsOn)
        {
            return app;
        }

        app.Use(async (context, next) =>
        {
            var id = context.Request.Headers[QikLogOptions.CorrelationHeader].ToString();
            if (!QikLogOptions.IsCorrelationId(id))
            {
                await next(context);
                return;
            }

            using (app.Logger.BeginScope(new Dictionary<string, object> { ["CorrelationId"] = id }))
            {
                try
                {
                    await next(context);
                }
                catch (Exception ex)
                {
                    // ASP.NET Core logs this too, but after the ID has left the scope.
                    LogThrew(app.Logger, ex, context.Request.Method, context.Request.Path.Value);
                    throw;
                }
            }
        });
        return app;
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "{Method} {Path} threw")]
    private static partial void LogThrew(ILogger logger, Exception exception, string method, string? path);
}
