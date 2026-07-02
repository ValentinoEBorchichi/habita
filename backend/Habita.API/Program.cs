using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Habita.API.Configuration;
using Habita.API.Data;
using Habita.API.Hubs;
using Habita.API.Infrastructure;
using Habita.API.Models;
using Habita.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// QuestPDF Community license: free for individuals and orgs with < US$1M annual revenue
// (an educational project qualifies). Must be set before generating any PDF (StatsService).
QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;

const string DevCorsPolicy = "DevCors";

// EF Core + PostgreSQL
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

// ASP.NET Core Identity
builder.Services
    .AddIdentity<User, IdentityRole>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 8;
    })
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

// JWT authentication
var jwt = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();
builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection(JwtOptions.SectionName));

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwt.Issuer,
            ValidAudience = jwt.Audience,
            IssuerSigningKey = string.IsNullOrEmpty(jwt.Key)
                ? null
                : new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key))
        };

        // Allow SignalR to read the token from the query string during the handshake.
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var accessToken = context.Request.Query["access_token"];
                var path = context.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
                {
                    context.Token = accessToken;
                }
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization();

// CORS: open in development (the backend supports the future web client from day one).
builder.Services.AddCors(options =>
{
    options.AddPolicy(DevCorsPolicy, policy =>
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod());
});

builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
        // Enums travel as strings ('High', 'Pending', 'Confirm') to match the client contract.
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
// camelCase payloads so the SignalR events match the REST contract the client types expect
// (categoryName, alertId, …). Enums already travel as strings inside the event payloads.
builder.Services
    .AddSignalR()
    .AddJsonProtocol(options =>
        options.PayloadSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase);
builder.Services.AddOpenApi();

// RFC 7807 ProblemDetails for errors (incl. unhandled exceptions).
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

// Application services
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IAlertService, AlertService>();
builder.Services.AddScoped<IAlertRealtimeNotifier, AlertRealtimeNotifier>();
builder.Services.AddScoped<IReputationService, ReputationService>();
builder.Services.AddScoped<IStatsService, StatsService>();
builder.Services.AddSingleton<ITokenService, TokenService>();
builder.Services.AddSingleton<ITextSanitizer, TextSanitizer>();
builder.Services.AddScoped<IVerificationService, VerificationService>();

// Email: real SMTP when the "Smtp" section is configured (Gmail SMTP + app password works),
// otherwise the dev mock that just logs the code/token. SMS is always mocked for now (TODO Twilio).
builder.Services.Configure<SmtpOptions>(builder.Configuration.GetSection(SmtpOptions.SectionName));
var smtp = builder.Configuration.GetSection(SmtpOptions.SectionName).Get<SmtpOptions>() ?? new SmtpOptions();
if (smtp.IsConfigured)
    builder.Services.AddSingleton<IEmailSender, SmtpEmailSender>();
else
    builder.Services.AddSingleton<IEmailSender, MockEmailSender>();
builder.Services.AddSingleton<ISmsSender, MockSmsSender>();

// Firebase Storage (signed upload URLs, §8/§14). Fail fast if misconfigured so a broken
// setup surfaces at startup instead of on the first photo upload.
var firebase = builder.Configuration.GetSection(FirebaseOptions.SectionName).Get<FirebaseOptions>()
    ?? throw new InvalidOperationException("Missing 'Firebase' configuration section.");
firebase.ResolveAndValidate(builder.Environment.ContentRootPath);
builder.Services.Configure<FirebaseOptions>(builder.Configuration.GetSection(FirebaseOptions.SectionName));
builder.Services.AddSingleton<IStorageService, FirebaseStorageService>();

var app = builder.Build();

// Surface which email sender is active so a misconfigured SMTP (→ silent mock) is obvious.
app.Logger.LogInformation(
    "Email sender: {Sender}",
    smtp.IsConfigured ? $"SMTP ({smtp.Host})" : "Mock (dev — logs the code, no real email)");

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    await DbSeeder.SeedAsync(app.Services);

    app.MapOpenApi();
    app.MapScalarApiReference();
    app.UseCors(DevCorsPolicy);
}
else
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
app.MapHub<AlertsHub>("/hubs/alerts");

app.Run();

// Exposed so the test host (WebApplicationFactory) can reference the entry point.
public partial class Program;
