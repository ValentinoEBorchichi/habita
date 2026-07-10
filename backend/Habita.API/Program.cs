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

// Licencia Community de QuestPDF (gratis para proyectos como este). Debe fijarse antes
// de generar cualquier PDF.
QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;

const string DevCorsPolicy = "DevCors";

// EF Core + PostgreSQL
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

// Identity de ASP.NET Core
builder.Services
    .AddIdentity<User, IdentityRole>(options =>
    {
        options.User.RequireUniqueEmail = true;
        options.Password.RequiredLength = 8;
    })
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

// Autenticación JWT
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

        // Permite que SignalR lea el token del query string durante el handshake.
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

// CORS: abierto en desarrollo (el backend soporta el futuro cliente web desde el inicio).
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
        // Los enums viajan como strings ('High', 'Pending', 'Confirm') para coincidir con el cliente.
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
// Payloads en camelCase para que los eventos de SignalR coincidan con el contrato REST del cliente.
builder.Services
    .AddSignalR()
    .AddJsonProtocol(options =>
        options.PayloadSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase);
builder.Services.AddOpenApi();

// ProblemDetails (RFC 7807) para los errores, incluidas las excepciones no manejadas.
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

// Servicios de la aplicación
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

// Email: SMTP real si la sección "Smtp" está configurada; si no, el mock de dev que solo
// registra el código/token en logs. El SMS por ahora siempre es mock.
builder.Services.Configure<SmtpOptions>(builder.Configuration.GetSection(SmtpOptions.SectionName));
var smtp = builder.Configuration.GetSection(SmtpOptions.SectionName).Get<SmtpOptions>() ?? new SmtpOptions();
if (smtp.IsConfigured)
    builder.Services.AddSingleton<IEmailSender, SmtpEmailSender>();
else
    builder.Services.AddSingleton<IEmailSender, MockEmailSender>();
builder.Services.AddSingleton<ISmsSender, MockSmsSender>();

// Firebase Storage (URLs firmadas de subida). Falla rápido si está mal configurado, para que
// el problema aparezca al arrancar y no en la primera subida de foto.
var firebase = builder.Configuration.GetSection(FirebaseOptions.SectionName).Get<FirebaseOptions>()
    ?? throw new InvalidOperationException("Missing 'Firebase' configuration section.");
firebase.ResolveAndValidate(builder.Environment.ContentRootPath);
builder.Services.Configure<FirebaseOptions>(builder.Configuration.GetSection(FirebaseOptions.SectionName));
builder.Services.AddSingleton<IStorageService, FirebaseStorageService>();

var app = builder.Build();

// Muestra qué emisor de email está activo para que un SMTP mal configurado sea evidente.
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

// Se expone para que el host de tests (WebApplicationFactory) pueda referenciar el entry point.
public partial class Program;
