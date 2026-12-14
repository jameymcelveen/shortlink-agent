using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.Extensions.Options;

namespace ShortlinkAgent.Api;

/// <summary>
/// Sends the API's log lines to a QikLog log link, with the browser's x-correlation-id on each one, and tells the
/// web app which link to send its own lines to. Off unless QikLog:Link is set. See docs/process/LIVE-LOGS.md.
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
    /// When a link is set, gives every request a correlation ID (see <see cref="CorrelationIds"/>), puts it in the log
    /// scope so every line the request writes carries it, and returns it in the x-correlation-id response header.
    /// The ID can come from the caller, so it is only for finding lines, never for deciding anything.
    /// </summary>
    public static WebApplication UseLiveLogs(this WebApplication app)
    {
        var options = app.Services.GetRequiredService<IOptions<QikLogOptions>>().Value;
        // Says only whether it is on. The link itself is never written to the logs.
        LogLiveLogs(app.Logger, options.IsOn ? "on" : "off");
        if (!options.IsOn)
        {
            return app;
        }

        app.Use(async (context, next) =>
        {
            var (id, setCookie) = CorrelationIds.Choose(
                context.Request.Headers[QikLogOptions.CorrelationHeader].ToString(),
                context.Request.Cookies[CorrelationIds.CookieName],
                CorrelationIds.NewId);

            // Added as the response starts, so an error page that clears the headers still carries them.
            context.Response.OnStarting(() =>
            {
                context.Response.Headers[QikLogOptions.CorrelationHeader] = id;
                if (setCookie)
                {
                    context.Response.Cookies.Append(CorrelationIds.CookieName, id, new CookieOptions
                    {
                        HttpOnly = true,
                        Secure = true,
                        SameSite = SameSiteMode.Lax,
                        IsEssential = false,
                    });
                }

                return Task.CompletedTask;
            });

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

    /// <summary>
    /// GET /live-logs gives the web app the link, so swapping links never needs a new web build. Anyone who opens
    /// the site sees the link anyway, because the browser sends its lines there. 404 while live logs are off.
    /// </summary>
    public static void MapLiveLogEndpoints(this IEndpointRouteBuilder app) =>
        app.MapGet("/live-logs", GetLink).WithName("GetLiveLogLink").WithTags("Diagnostics")
            .WithSummary("The QikLog log link the web app sends its lines to, when live logs are on")
            .WithDescription("404 when live logs are off. Never cached. Anyone with the link can read its lines.");

    private static Results<Ok<LiveLogLink>, NotFound> GetLink(IOptions<QikLogOptions> options, HttpContext context)
    {
        context.Response.Headers.CacheControl = "no-store";
        return options.Value.IsOn
            ? TypedResults.Ok(new LiveLogLink(options.Value.Link!))
            : TypedResults.NotFound();
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "QikLog live logs are {State}")]
    private static partial void LogLiveLogs(ILogger logger, string state);

    [LoggerMessage(Level = LogLevel.Error, Message = "{Method} {Path} threw")]
    private static partial void LogThrew(ILogger logger, Exception exception, string method, string? path);
}
