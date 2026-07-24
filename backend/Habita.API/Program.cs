using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Habita.API.Configuration;
using Habita.API.Data;
using Habita.API.Hubs;
using Habita.API.Infrastructure;
using Habita.API.Infrastructure.Tenancy;
using Habita.API.Models;
using Habita.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Options;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Licencia Community de QuestPDF (gratis para proyectos como este). Debe fijarse antes
// de generar cualquier PDF.
QuestPDF.Settings.License = QuestPDF.Infrastructure.LicenseType.Community;

const string DevCorsPolicy = "DevCors";

// EF Core + PostgreSQL. El AppDbContext recibe el ITenantProvider del scope (Bloque B) para
// aplicar el filtro global de tenant; en runtime siempre es el HttpContextTenantProvider.
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ITenantProvider, HttpContextTenantProvider>();
builder.Services.AddDbContext<AppDbContext>((sp, options) =>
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

// Multi-tenancy (Bloque B): tenant por defecto para guests/registros nuevos.
builder.Services.Configure<TenancyOptions>(builder.Configuration.GetSection(TenancyOptions.SectionName));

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

// Rate limiting: freno básico de fuerza bruta / spam en los endpoints de auth que verifican
// contraseña o disparan un SMS/email (login, y los request-code de guest/registro). 5 intentos
// cada 5 minutos por IP; sin cola (rechaza directo con 429). Nativo de ASP.NET Core, sin
// paquete nuevo.
builder.Services.AddRateLimiter(options =>
{
    options.OnRejected = async (context, ct) =>
    {
        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        var problemDetails = context.HttpContext.RequestServices.GetRequiredService<IProblemDetailsService>();
        await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context.HttpContext,
            ProblemDetails = new ProblemDetails
            {
                Status = StatusCodes.Status429TooManyRequests,
                Title = "Demasiados intentos. Probá de nuevo en unos minutos.",
            },
        });
    };

    options.AddPolicy("auth", httpContext => RateLimitPartition.GetFixedWindowLimiter(
        partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        factory: _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 5,
            Window = TimeSpan.FromMinutes(5),
            QueueLimit = 0,
        }));
});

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
builder.Services.AddScoped<IModuleService, ModuleService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IReportRealtimeNotifier, ReportRealtimeNotifier>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IReputationService, ReputationService>();
builder.Services.AddScoped<IStatsService, StatsService>();
builder.Services.AddSingleton<ITokenService, TokenService>();
builder.Services.AddSingleton<ITextSanitizer, TextSanitizer>();
builder.Services.AddScoped<IVerificationService, VerificationService>();

// Geocoding (buscador de zona/dirección del mapa ciudadano): sin key configurada, el servicio
// devuelve null solo (ver GeocodingOptions/GeocodingService), no bloquea el arranque.
builder.Services.Configure<GeocodingOptions>(builder.Configuration.GetSection(GeocodingOptions.SectionName));
builder.Services.AddHttpClient<IGeocodingService, GeocodingService>(client =>
    client.Timeout = TimeSpan.FromSeconds(5));

// Validación antifraude de fotos (GPS + frescura del EXIF) antes de crear una alerta con foto.
builder.Services.AddHttpClient<IImageValidationService, ImageValidationService>(client =>
    client.Timeout = TimeSpan.FromSeconds(10));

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

// Firebase Cloud Messaging (push). Reusa la misma credencial de arriba; la FirebaseApp se crea
// perezosamente en el primer envío real (ver FirebasePushMessagingClient), así que un
// firebase-admin.json de mentira (como el que usa TestAppFactory) nunca se llega a parsear.
builder.Services.AddSingleton<IPushMessagingClient, FirebasePushMessagingClient>();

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

// Fail-fast (Bloque B): el tenant por defecto configurado tiene que existir en la base, o
// cada guest/registro emitiría un claim de tenant inexistente y no vería ni podría crear nada.
// Corre después del seed (que aplica migraciones y siembra el Tenant #1).
await using (var tenantCheckScope = app.Services.CreateAsyncScope())
{
    var db = tenantCheckScope.ServiceProvider.GetRequiredService<AppDbContext>();
    var defaultTenantId = tenantCheckScope.ServiceProvider
        .GetRequiredService<IOptions<TenancyOptions>>().Value.DefaultTenantId;
    if (!await db.Tenants.AnyAsync(t => t.Id == defaultTenantId && t.IsActive))
        throw new InvalidOperationException(
            $"Tenancy:DefaultTenantId = {defaultTenantId} no existe o está inactivo en la base. " +
            "Revisá la configuración o el seed del Tenant por defecto.");
}

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

app.MapControllers();
app.MapHub<ReportsHub>("/hubs/reports");

app.Run();

// Se expone para que el host de tests (WebApplicationFactory) pueda referenciar el entry point.
public partial class Program;
