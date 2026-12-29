using System;
using System.Diagnostics;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class BreakRush : Form
{
    private readonly WebView2 game = new WebView2();
    private readonly bool smoke;
    private readonly string page = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "index.html");
    private bool expanded;
    private Rectangle normal;
    private FormWindowState state;

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var app = new BreakRush(Array.IndexOf(args, "--self-test") >= 0);
        Application.Run(app);
        return Environment.ExitCode;
    }

    BreakRush(bool test)
    {
        smoke = test;
        if (smoke) Environment.ExitCode = 2;
        Text = "裂空对决 · BREAK RUSH";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(9, 10, 18);
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(1280, 720);
        MinimumSize = new Size(800, 500);
        if (Screen.PrimaryScreen.WorkingArea.Width <= 1300) WindowState = FormWindowState.Maximized;
        game.Dock = DockStyle.Fill;
        game.DefaultBackgroundColor = BackColor;
        Controls.Add(game);
        Shown += StartGame;
    }

    void FullScreen()
    {
        if (!expanded)
        {
            normal = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            state = WindowState;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = Screen.FromControl(this).Bounds;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = normal;
            WindowState = state;
        }
        expanded = !expanded;
    }

    async void StartGame(object sender, EventArgs args)
    {
        try
        {
            var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                                       "BreakRush", "WebViewData");
            var env = await CoreWebView2Environment.CreateAsync(null, profile);
            await game.EnsureCoreWebView2Async(env);
            var browser = game.CoreWebView2;
            browser.Settings.AreDevToolsEnabled = false;
            browser.Settings.AreDefaultContextMenusEnabled = false;
            browser.Settings.AreBrowserAcceleratorKeysEnabled = false;
            browser.Settings.IsZoomControlEnabled = false;
            browser.NewWindowRequested += (s, e) => e.Handled = true;
            browser.PermissionRequested += (s, e) => e.State = CoreWebView2PermissionState.Deny;
            var source = new Uri(page);
            browser.NavigationStarting += (s, e) => e.Cancel = !source.Equals(new Uri(e.Uri));
            browser.WebMessageReceived += (s, e) => {
                if (source.Equals(new Uri(e.Source)) && e.TryGetWebMessageAsString() == "fullscreen") FullScreen();
            };
            if (smoke) browser.NavigationCompleted += Verify;
            browser.Navigate(source.AbsoluteUri);
            game.Focus();
        }
        catch (Exception ex)
        {
            if (smoke) Console.Error.WriteLine(ex);
            else if (MessageBox.Show("未能启动游戏窗口。请检查 Microsoft Edge WebView2 运行时。要用默认浏览器打开离线版吗？",
                     Text, MessageBoxButtons.YesNo) == DialogResult.Yes)
                Process.Start(new ProcessStartInfo(page) { UseShellExecute = true });
            Close();
        }
    }

    async void Verify(object sender, CoreWebView2NavigationCompletedEventArgs args)
    {
        try
        {
            if (!args.IsSuccess) return;
            var result = await game.ExecuteScriptAsync(@"(()=>{
                if(document.querySelectorAll('.tile').length!==32)return false;
                const action=a=>document.querySelector('[data-action='+a+']').click();
                action('prev');action('start');action('moves');action('try2');
                return !document.getElementById('battle').hidden;
            })()");
            if (result != "true") return;
            await Task.Delay(1600);
            var rendered = await game.ExecuteScriptAsync(@"(()=>{
                const c=document.getElementById('screen');
                return c.toDataURL('image/png').length>80000 && document.getElementById('overlay').hidden;
            })()");
            if (rendered == "true") Environment.ExitCode = 0;
        }
        catch (Exception ex) { Console.Error.WriteLine(ex); }
        finally { Close(); }
    }
}
