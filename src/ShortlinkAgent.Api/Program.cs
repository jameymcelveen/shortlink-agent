using ShortlinkAgent.Agent;
using ShortlinkAgent.Api;
using ShortlinkAgent.Data;
using ShortlinkAgent.Links;
using ShortlinkAgent.Payments;

var builder = WebApplication.CreateBuilder(args);
builder.AddLiveLogs();

builder.Services.AddOptions<ShortLinkOptions>()
    .BindConfiguration(ShortLinkOptions.SectionName)
    .ValidateDataAnnotations()
    .ValidateOnStart();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<ICodeGenerator, CodeGenerator>();
builder.Services.AddSingleton<IUrlGuard, UrlGuard>();
builder.Services.AddScoped<ILinkService, LinkService>();
builder.Services.AddStorage(builder.Configuration);
builder.Services.AddReviewAgent(builder.Configuration);
builder.Services.AddSingleton<ReviewRateLimit>();
builder.Services.AddX402Payments();

builder.Services.AddClientAddressFromProxy();
builder.Services.AddWebAppCors();
builder.Services.AddPerAddressRateLimit();
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails(problems => problems.CustomizeProblemDetails = context =>
{
    // Only a body that could not be read gets here without its own message.
    if (context.ProblemDetails is { Status: StatusCodes.Status400BadRequest, Detail: null })
    {
        context.ProblemDetails.Detail = "The request body must be JSON with a url field and, optionally, a review field.";
    }
});
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false);

var app = builder.Build();

// First, so every line a request writes carries its correlation ID. Does nothing unless QikLog:Link is set.
app.UseLiveLogs();
app.UseForwardedHeaders();
app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors();
app.UseRateLimiter();

app.MapHealthChecks("/health").DisableRateLimiting();
app.MapOpenApi();
app.MapLinkEndpoints();
app.MapAgentEndpoints();
app.MapPaymentEndpoints();
app.MapLiveLogEndpoints();

app.Run();
