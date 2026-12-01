using Microsoft.Web.WebView2.Core;
using System.Diagnostics;
using System.IO;
using System.Net.Http;
using System.Windows;

namespace CoDriverBuilder;

public partial class MainWindow : Window
{
    private readonly string _appRoot;
    private readonly string _url = "http://127.0.0.1:8765";
    private Process? _server;
    private bool _ownsServer;
    private bool _closing;

    public MainWindow()
    {
        InitializeComponent();
        _appRoot = FindAppRoot(AppContext.BaseDirectory);
        Loaded += MainWindow_Loaded;
    }

    private static string FindAppRoot(string start)
    {
        var dir = new DirectoryInfo(start);
        while (dir is not null)
        {
            if (File.Exists(Path.Combine(dir.FullName, "server.mjs")) && File.Exists(Path.Combine(dir.FullName, "index.html")))
                return dir.FullName;
            dir = dir.Parent;
        }
        throw new DirectoryNotFoundException("Nie znaleziono plików CoDriver Builder. Uruchom aplikację z folderu V2\\CoDriverBuilder.");
    }

    private async void MainWindow_Loaded(object sender, RoutedEventArgs e)
    {
        try
        {
            LoadingMessage.Text = "Uruchamiam lokalny silnik audio i sprawdzam FFmpeg…";
            await StartServerAsync();
            LoadingMessage.Text = "Otwieram panel nagrywania…";
            var userData = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "CoDriverBuilder", "WebView2");
            var environment = await CoreWebView2Environment.CreateAsync(userDataFolder: userData);
            await AppView.EnsureCoreWebView2Async(environment);
            AppView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
            AppView.CoreWebView2.Settings.AreDevToolsEnabled = false;
            AppView.CoreWebView2.Settings.IsStatusBarEnabled = false;
            AppView.CoreWebView2.PermissionRequested += (_, args) =>
            {
                if (args.PermissionKind == CoreWebView2PermissionKind.Microphone)
                    args.State = CoreWebView2PermissionState.Allow;
            };
            AppView.CoreWebView2.NavigationStarting += (_, args) =>
            {
                if (!args.Uri.StartsWith(_url, StringComparison.OrdinalIgnoreCase)) args.Cancel = true;
            };
            AppView.CoreWebView2.NavigationCompleted += (_, args) =>
            {
                if (args.IsSuccess)
                {
                    LoadingOverlay.Visibility = Visibility.Collapsed;
                    WindowStatus.Text = "Silnik gotowy · mikrofon jest używany po wybraniu Nagraj";
                }
            };
            AppView.Source = new Uri(_url);
        }
        catch (Exception ex)
        {
            LoadingMessage.Text = "Nie udało się uruchomić aplikacji: " + ex.Message;
            WindowStatus.Text = "Błąd uruchamiania";
        }
    }

    private async Task StartServerAsync()
    {
        using var client = new HttpClient { Timeout = TimeSpan.FromMilliseconds(700) };
        try
        {
            using var response = await client.GetAsync(_url + "/api/status");
            if (response.IsSuccessStatusCode) return;
        }
        catch { }

        var node = FindExecutable("node.exe") ?? throw new FileNotFoundException("Nie znaleziono Node.js. Zainstaluj Node.js i uruchom aplikację ponownie.");
        var start = new ProcessStartInfo(node, "server.mjs")
        {
            WorkingDirectory = _appRoot,
            UseShellExecute = false,
            CreateNoWindow = true,
            WindowStyle = ProcessWindowStyle.Hidden,
            RedirectStandardOutput = true,
            RedirectStandardError = true
        };
        _server = Process.Start(start) ?? throw new InvalidOperationException("Nie udało się uruchomić silnika nagrywania.");
        _ownsServer = true;
        _ = _server.StandardOutput.ReadToEndAsync();
        _ = _server.StandardError.ReadToEndAsync();
        for (var i = 0; i < 80; i++)
        {
            await Task.Delay(250);
            if (_server.HasExited) throw new InvalidOperationException("Silnik zakończył pracę. Sprawdź, czy FFmpeg i Node.js są dostępne w PATH.");
            try
            {
                using var response = await client.GetAsync(_url + "/api/status");
                if (response.IsSuccessStatusCode) return;
            }
            catch { }
        }
        throw new TimeoutException("Silnik nagrywania nie odpowiedział na porcie 8765.");
    }

    private static string? FindExecutable(string name)
    {
        var path = Environment.GetEnvironmentVariable("PATH") ?? string.Empty;
        foreach (var dir in path.Split(Path.PathSeparator, StringSplitOptions.RemoveEmptyEntries))
        {
            var candidate = Path.Combine(dir.Trim('"'), name);
            if (File.Exists(candidate)) return candidate;
        }
        return null;
    }

    private void Window_Closing(object? sender, System.ComponentModel.CancelEventArgs e)
    {
        if (_closing) return;
        _closing = true;
        if (_ownsServer && _server is { HasExited: false })
        {
            try { _server.Kill(entireProcessTree: true); } catch { }
        }
    }
}
