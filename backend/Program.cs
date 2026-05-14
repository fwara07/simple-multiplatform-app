using System.Collections.Concurrent;
using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using Hangfire;
using Hangfire.InMemory;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(o =>
    o.AddDefaultPolicy(p =>
        p.WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod()));

builder.Services.ConfigureHttpJsonOptions(opts =>
{
    opts.SerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
});

builder.Services.AddHangfire(c => c.UseInMemoryStorage());
builder.Services.AddHangfireServer();

builder.Services.AddSingleton<WsManager>();

var app = builder.Build();

app.UseCors();
app.UseWebSockets();
app.UseHangfireDashboard("/hangfire");

var users = new List<User>
{
    new("1", "Alice Martin", "alice@example.com", "admin", "2024-01-15T09:00:00Z"),
    new("2", "Bob Chen", "bob@example.com", "user", "2024-03-22T14:30:00Z"),
    new("3", "Carol White", "carol@example.com", "viewer", "2024-06-01T08:15:00Z"),
    new("4", "David Kim", "david@example.com", "user", "2024-08-10T11:45:00Z"),
};

var courses = new List<Course>
{
    new("c1", "1", "2026-05-20T13:00:00Z", 60, "Marc Tremblay", "Toyota Corolla — ABC 123", "scheduled", null),
    new("c2", "1", "2026-05-22T15:30:00Z", 90, "Sophie Lavoie", "Honda Civic — XYZ 789", "scheduled", "Highway practice"),
    new("c3", "1", "2026-05-10T10:00:00Z", 60, "Marc Tremblay", "Toyota Corolla — ABC 123", "completed", "Parallel parking"),
    new("c4", "2", "2026-05-21T09:00:00Z", 60, "Marc Tremblay", "Toyota Corolla — ABC 123", "scheduled", null),
};

var jsonOpts = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

void BroadcastInvalidate(WsManager m, string entity, string? id = null) =>
    m.Broadcast(JsonSerializer.Serialize(new { type = "invalidate", entity, id }, jsonOpts));

// Users
app.MapGet("/api/users", () => new { data = users, total = users.Count });

app.MapGet("/api/users/{id}", (string id) =>
{
    var u = users.FirstOrDefault(x => x.Id == id);
    return u is null
        ? Results.NotFound(new { error = "User not found" })
        : Results.Ok(u);
});

app.MapPut("/api/users/{id}", (string id, UpdateUserRequest req, WsManager m) =>
{
    var idx = users.FindIndex(x => x.Id == id);
    if (idx == -1) return Results.NotFound(new { error = "User not found" });
    var u = users[idx];
    if (req.Name is not null) u = u with { Name = req.Name };
    if (req.Email is not null) u = u with { Email = req.Email };
    if (req.Role is not null) u = u with { Role = req.Role };
    users[idx] = u;
    BroadcastInvalidate(m, "users", id);
    return Results.Ok(u);
});

app.MapDelete("/api/users/{id}", (string id, WsManager m) =>
{
    var idx = users.FindIndex(x => x.Id == id);
    if (idx == -1) return Results.NotFound(new { error = "User not found" });
    users.RemoveAt(idx);
    BroadcastInvalidate(m, "users");
    return Results.Ok(new { ok = true });
});

// Courses
app.MapGet("/api/courses", (string? userId) =>
{
    var filtered = userId is null
        ? courses
        : courses.Where(c => c.UserId == userId).ToList();
    return new { data = filtered, total = filtered.Count };
});

app.MapGet("/api/courses/{id}", (string id) =>
{
    var c = courses.FirstOrDefault(x => x.Id == id);
    return c is null
        ? Results.NotFound(new { error = "Course not found" })
        : Results.Ok(c);
});

app.MapPost("/api/courses", (Course payload, WsManager m) =>
{
    var c = payload with { Id = "c" + DateTime.UtcNow.Ticks };
    courses.Add(c);
    BroadcastInvalidate(m, "courses", c.Id);
    return Results.Created($"/api/courses/{c.Id}", c);
});

app.MapPut("/api/courses/{id}", (string id, Course patch, WsManager m) =>
{
    var idx = courses.FindIndex(x => x.Id == id);
    if (idx == -1) return Results.NotFound(new { error = "Course not found" });
    courses[idx] = patch with { Id = id };
    BroadcastInvalidate(m, "courses", id);
    return Results.Ok(courses[idx]);
});

app.MapDelete("/api/courses/{id}", (string id, WsManager m) =>
{
    var idx = courses.FindIndex(x => x.Id == id);
    if (idx == -1) return Results.NotFound(new { error = "Course not found" });
    courses.RemoveAt(idx);
    BroadcastInvalidate(m, "courses", id);
    return Results.Ok(new { ok = true });
});

// Notifications
app.MapPost("/api/push/send", (PushRequest req, WsManager m) =>
{
    var json = JsonSerializer.Serialize(
        new { title = req.Title, body = req.Body, url = req.Url, tag = req.Tag },
        jsonOpts);

    var delivered = req.UserId is null
        ? m.Broadcast(json)
        : m.SendToUser(req.UserId, json);

    if (req.UserId is not null && delivered == 0)
    {
        return Results.NotFound(new { error = $"User {req.UserId} not connected" });
    }
    return Results.Ok(new { ok = true, delivered });
});

// Print (queued through Hangfire with retry)
app.MapPost("/api/print/send", (PrintRequest req) =>
{
    if (string.IsNullOrEmpty(req.Url))
        return Results.BadRequest(new { error = "url is required" });
    if (string.IsNullOrEmpty(req.UserId))
        return Results.BadRequest(new { error = "userId is required" });

    var jobId = BackgroundJob.Enqueue<PrintDispatcher>(
        d => d.Dispatch(req.UserId, req.Url, req.Copies ?? 1, 0));

    return Results.Ok(new { ok = true, jobId });
});

app.MapGet("/api/health", () => new { ok = true });

// WebSocket
app.Map("/ws", async (HttpContext ctx, WsManager m) =>
{
    if (!ctx.WebSockets.IsWebSocketRequest)
    {
        ctx.Response.StatusCode = 400;
        return;
    }
    var userId = ctx.Request.Query["userId"].ToString();
    if (string.IsNullOrEmpty(userId))
    {
        ctx.Response.StatusCode = 400;
        await ctx.Response.WriteAsync("userId required");
        return;
    }

    using var socket = await ctx.WebSockets.AcceptWebSocketAsync();
    m.Add(userId, socket);
    Console.WriteLine($"WS connected user={userId}. Total users: {m.UserCount}");

    var buffer = new byte[4096];
    try
    {
        while (socket.State == WebSocketState.Open)
        {
            var result = await socket.ReceiveAsync(buffer, CancellationToken.None);
            if (result.MessageType == WebSocketMessageType.Close)
            {
                await socket.CloseAsync(WebSocketCloseStatus.NormalClosure, "", CancellationToken.None);
                break;
            }
        }
    }
    catch { }

    m.Remove(userId, socket);
    Console.WriteLine($"WS disconnected user={userId}. Total users: {m.UserCount}");
});

app.Run();

record User(string Id, string Name, string Email, string Role, string CreatedAt);
record Course(
    string Id,
    string UserId,
    string ScheduledAt,
    int DurationMinutes,
    string InstructorName,
    string Vehicle,
    string Status,
    string? Notes);
record UpdateUserRequest(string? Name, string? Email, string? Role);
record PushRequest(string Title, string Body, string? Url, string? Tag, string? UserId);
record PrintRequest(string UserId, string Url, int? Copies);

class WsManager
{
    private readonly ConcurrentDictionary<string, HashSet<WebSocket>> _byUser = new();
    private readonly object _lock = new();

    public int UserCount => _byUser.Count;

    public void Add(string userId, WebSocket socket)
    {
        lock (_lock)
        {
            if (!_byUser.TryGetValue(userId, out var set))
            {
                set = new HashSet<WebSocket>();
                _byUser[userId] = set;
            }
            set.Add(socket);
        }
    }

    public void Remove(string userId, WebSocket socket)
    {
        lock (_lock)
        {
            if (_byUser.TryGetValue(userId, out var set))
            {
                set.Remove(socket);
                if (set.Count == 0) _byUser.TryRemove(userId, out _);
            }
        }
    }

    public int Broadcast(string json)
    {
        var bytes = Encoding.UTF8.GetBytes(json);
        List<WebSocket> targets;
        lock (_lock)
            targets = _byUser.Values.SelectMany(s => s)
                .Where(s => s.State == WebSocketState.Open).ToList();
        int count = 0;
        foreach (var s in targets)
        {
            try
            {
                _ = s.SendAsync(bytes, WebSocketMessageType.Text, true, CancellationToken.None);
                count++;
            }
            catch { }
        }
        return count;
    }

    public int SendToUser(string userId, string json)
    {
        var bytes = Encoding.UTF8.GetBytes(json);
        List<WebSocket> targets;
        lock (_lock)
        {
            if (!_byUser.TryGetValue(userId, out var set)) return 0;
            targets = set.Where(s => s.State == WebSocketState.Open).ToList();
        }
        int count = 0;
        foreach (var s in targets)
        {
            try
            {
                _ = s.SendAsync(bytes, WebSocketMessageType.Text, true, CancellationToken.None);
                count++;
            }
            catch { }
        }
        return count;
    }
}

class PrintDispatcher
{
    private readonly WsManager _ws;
    public PrintDispatcher(WsManager ws) { _ws = ws; }

    public Task Dispatch(string userId, string url, int copies, int attempt)
    {
        var json = JsonSerializer.Serialize(
            new { type = "print", url, copies },
            new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase });

        var delivered = _ws.SendToUser(userId, json);
        if (delivered > 0)
        {
            Console.WriteLine($"[print] delivered to user={userId} on attempt {attempt + 1}");
            return Task.CompletedTask;
        }

        if (attempt >= 5)
        {
            Console.WriteLine($"[print] gave up after {attempt + 1} attempts for user={userId}");
            return Task.CompletedTask;
        }

        BackgroundJob.Schedule<PrintDispatcher>(
            d => d.Dispatch(userId, url, copies, attempt + 1),
            TimeSpan.FromSeconds(30));

        Console.WriteLine(
            $"[print] user={userId} not connected, retrying in 30s (attempt {attempt + 1}/5)");
        return Task.CompletedTask;
    }
}
