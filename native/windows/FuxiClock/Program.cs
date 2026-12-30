using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace FuxiClock
{
    internal static class NativeMethods
    {
        public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        public static extern IntPtr FindWindowEx(IntPtr parent, IntPtr childAfter, string className, string windowTitle);

        [DllImport("user32.dll")]
        public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

        [DllImport("user32.dll")]
        public static extern IntPtr SendMessageTimeout(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam,
            uint fuFlags, uint uTimeout, out IntPtr lpdwResult);

        [DllImport("user32.dll")]
        public static extern bool SetParent(IntPtr hWndChild, IntPtr hWndNewParent);

        [DllImport("user32.dll")]
        public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

        [DllImport("user32.dll")]
        public static extern bool SetCursorPos(int X, int Y);

        [DllImport("user32.dll")]
        public static extern bool ShowCursor(bool bShow);

        public static readonly IntPtr HWND_BOTTOM = new IntPtr(1);
        public const uint SWP_NOSIZE = 0x0001;
        public const uint SWP_NOMOVE = 0x0002;
        public const uint SWP_NOACTIVATE = 0x0010;

        /// <summary>找到桌面图标后方的 WorkerW 窗口，用于把壁纸挂到桌面底层。</summary>
        public static IntPtr FindWallpaperWorker()
        {
            IntPtr progman = FindWindow("Progman", null);
            if (progman != IntPtr.Zero)
            {
                SendMessageTimeout(progman, 0x052C, IntPtr.Zero, IntPtr.Zero, 0, 1000, out _);
            }
            IntPtr workerw = IntPtr.Zero;
            EnumWindows((tophandle, topparamhandle) =>
            {
                if (FindWindowEx(tophandle, IntPtr.Zero, "SHELLDLL_DefView", null) != IntPtr.Zero)
                {
                    workerw = FindWindowEx(IntPtr.Zero, tophandle, "WorkerW", null);
                }
                return true;
            }, IntPtr.Zero);
            if (workerw == IntPtr.Zero && progman != IntPtr.Zero)
            {
                workerw = FindWindowEx(progman, IntPtr.Zero, "WorkerW", null);
            }
            return workerw;
        }
    }

    internal static class AppPaths
    {
        public static string BaseDir => AppContext.BaseDirectory;
        public static string IndexPath => Path.Combine(BaseDir, "web", "index.html");
        public static string UserDataDir
        {
            get
            {
                string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "FuxiClock", "WebView2");
                Directory.CreateDirectory(dir);
                return dir;
            }
        }
    }

    internal static class WebHelper
    {
        public static void ApplySettings(WebView2 web)
        {
            try
            {
                var s = web.CoreWebView2.Settings;
                s.AreDefaultContextMenusEnabled = false;
                s.AreDevToolsEnabled = false;
                s.IsZoomControlEnabled = false;
                s.IsStatusBarEnabled = false;
                s.AreBrowserAcceleratorKeysEnabled = false;
                s.IsSwipeNavigationEnabled = false;
            }
            catch { }
        }

        public static async void Load(WebView2 web)
        {
            try
            {
                string udf = AppPaths.UserDataDir;
                var env = await CoreWebView2Environment.CreateAsync(null, udf, null);
                await web.EnsureCoreWebView2Async(env);
                ApplySettings(web);
                if (File.Exists(AppPaths.IndexPath))
                {
                    web.CoreWebView2.Navigate(new Uri(AppPaths.IndexPath).AbsoluteUri);
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show("伏羲钟需要系统已安装 Microsoft Edge WebView2 运行时。\n\n" + ex.Message,
                    "伏羲钟", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }

    // ---------------- 桌面动态壁纸宿主 ----------------
    internal class WallpaperForm : Form
    {
        private readonly WebView2 web = new WebView2();
        private readonly Screen screen;

        public WallpaperForm(Screen screen)
        {
            this.screen = screen;
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            Bounds = screen.Bounds;
            BackColor = Color.FromArgb(11, 20, 32);
            Text = "伏羲钟 · 动态桌面";
            web.Dock = DockStyle.Fill;
            web.DefaultBackgroundColor = Color.FromArgb(11, 20, 32);
            Controls.Add(web);
            Shown += (s, e) =>
            {
                IntPtr worker = NativeMethods.FindWallpaperWorker();
                if (worker != IntPtr.Zero)
                {
                    NativeMethods.SetParent(Handle, worker);
                    NativeMethods.SetWindowPos(Handle, NativeMethods.HWND_BOTTOM, 0, 0, 0, 0,
                        NativeMethods.SWP_NOMOVE | NativeMethods.SWP_NOSIZE | NativeMethods.SWP_NOACTIVATE);
                }
                WebHelper.Load(web);
            };
        }

        protected override bool ShowWithoutActivation => true;

        public void ReloadPage() { try { web.Reload(); } catch { } }
        public void LoadPage() { WebHelper.Load(web); }
    }

    // ---------------- 屏保宿主 ----------------
    internal class SaverWindow : Form
    {
        private readonly WebView2 web = new WebView2();
        private readonly bool preview;
        private static bool exitHooked;

        public SaverWindow(Rectangle bounds, bool preview, IntPtr parentHwnd = default)
        {
            this.preview = preview;
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            TopMost = !preview && parentHwnd == IntPtr.Zero;
            Bounds = bounds;
            BackColor = Color.FromArgb(11, 20, 32);
            KeyPreview = true;
            web.Dock = DockStyle.Fill;
            web.DefaultBackgroundColor = Color.FromArgb(11, 20, 32);
            Controls.Add(web);
            if (parentHwnd != IntPtr.Zero)
            {
                parentHwnd = parentHwnd;
            }
            Shown += (s, e) =>
            {
                if (parentHwnd != IntPtr.Zero)
                {
                    NativeMethods.SetParent(Handle, parentHwnd);
                }
                if (!preview && parentHwnd == IntPtr.Zero)
                {
                    NativeMethods.ShowCursor(false);
                }
                WebHelper.Load(web);
            };
            MouseMove += (s, e) => { if (!preview) SaverHost.ExitAll(); };
            MouseDown += (s, e) => { if (!preview) SaverHost.ExitAll(); };
            KeyDown += (s, e) => { if (!preview) SaverHost.ExitAll(); };
        }

        protected override bool ShowWithoutActivation => preview;
    }

    internal static class SaverHost
    {
        private static readonly List<Form> windows = new List<Form>();
        private static bool exiting;
        private static DateTime started = DateTime.MinValue;

        public static void Run(string[] args)
        {
            Application.EnableVisualStyles();
            started = DateTime.Now;
            bool preview = args.Length > 0 && (args[0].Equals("/p", StringComparison.OrdinalIgnoreCase) || args[0].Equals("-p", StringComparison.OrdinalIgnoreCase));
            IntPtr parent = IntPtr.Zero;
            if (preview && args.Length > 1)
            {
                long h;
                if (long.TryParse(args[1], out h)) parent = new IntPtr(h);
            }
            if (preview)
            {
                // 屏保预览：作为父窗口子控件显示
                if (parent != IntPtr.Zero)
                {
                    Rectangle r = Rectangle.Empty;
                    try { r = Control.FromHandle(parent)?.ClientRectangle ?? Screen.PrimaryScreen.Bounds; } catch { }
                    if (r.IsEmpty) r = new Rectangle(0, 0, 800, 450);
                    var f = new SaverWindow(r, true, parent);
                    f.Show();
                    Application.Run(f);
                    return;
                }
                // 无父窗口时直接全屏预览
            }
            foreach (Screen screen in Screen.AllScreens)
            {
                var f = new SaverWindow(screen.Bounds, false);
                windows.Add(f);
                f.Show();
            }
            if (windows.Count > 0) windows[0].Activate();
            Application.AddMessageFilter(new ExitMessageFilter());
            Application.Run(new ApplicationContext());
        }

        public static void ExitAll()
        {
            if (exiting) return;
            if ((DateTime.Now - started).TotalMilliseconds < 600) return; // 防止启动瞬间误触退出
            exiting = true;
            NativeMethods.ShowCursor(true);
            foreach (var f in windows)
            {
                try { f.Close(); } catch { }
            }
            Application.ExitThread();
        }

        private class ExitMessageFilter : IMessageFilter
        {
            public bool PreFilterMessage(ref Message m)
            {
                const int WM_KEYDOWN = 0x0100, WM_SYSKEYDOWN = 0x0104, WM_LBUTTONDOWN = 0x0201,
                    WM_RBUTTONDOWN = 0x0204, WM_MOUSEMOVE = 0x0200;
                if (m.Msg == WM_KEYDOWN || m.Msg == WM_SYSKEYDOWN || m.Msg == WM_LBUTTONDOWN || m.Msg == WM_RBUTTONDOWN)
                {
                    ExitAll();
                    return true;
                }
                if (m.Msg == WM_MOUSEMOVE)
                {
                    // 忽略启动后最初静止阶段，避免误退出
                    ExitAll();
                    return true;
                }
                return false;
            }
        }
    }

    // ---------------- 托盘主程序 ----------------
    internal class TrayContext : ApplicationContext
    {
        private readonly NotifyIcon tray;
        private readonly List<WallpaperForm> windows = new List<WallpaperForm>();
        private bool visible = true;

        public TrayContext()
        {
            tray = new NotifyIcon
            {
                Icon = SystemIcons.Application,
                Text = "伏羲钟 · 动态桌面",
                Visible = true
            };
            var menu = new ContextMenuStrip();
            menu.Items.Add("显示 / 隐藏桌面壁纸", null, (s, e) => ToggleWallpaper());
            menu.Items.Add("刷新壁纸", null, (s, e) => ReloadWallpaper());
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("预览屏保", null, (s, e) => LaunchSelf("/s"));
            menu.Items.Add("屏保设置…", null, (s, e) => OpenSaverSettings());
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("退出伏羲钟", null, (s, e) => ExitApp());
            tray.ContextMenuStrip = menu;
            tray.DoubleClick += (s, e) => LaunchSelf("/s");
            BuildWallpaper();
        }

        private void BuildWallpaper()
        {
            foreach (var w in windows) { try { w.Close(); w.Dispose(); } catch { } }
            windows.Clear();
            foreach (Screen screen in Screen.AllScreens)
            {
                var w = new WallpaperForm(screen);
                windows.Add(w);
                w.Show();
            }
        }

        private void ToggleWallpaper()
        {
            visible = !visible;
            foreach (var w in windows)
            {
                if (visible) { w.Show(); w.LoadPage(); } else { w.Hide(); }
            }
        }

        private void ReloadWallpaper() { BuildWallpaper(); }

        private void LaunchSelf(string arg)
        {
            try
            {
                string exe = Environment.ProcessPath ?? Process.GetCurrentProcess().MainModule.FileName;
                Process.Start(new ProcessStartInfo(exe, arg) { UseShellExecute = false });
            }
            catch { }
        }

        private void OpenSaverSettings()
        {
            try
            {
                Process.Start(new ProcessStartInfo("rundll32.exe", "shell32.dll,Control_RunDLL desk.cpl,,1") { UseShellExecute = true });
            }
            catch { }
        }

        private void ExitApp()
        {
            foreach (var w in windows) { try { w.Close(); } catch { } }
            tray.Visible = false;
            Application.Exit();
        }
    }

    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            string mode = args.Length > 0 ? args[0].ToLowerInvariant() : "";
            if (mode == "/s" || mode == "-s" || mode == "--saver")
            {
                SaverHost.Run(args);
                return;
            }
            if (mode == "/p" || mode == "-p")
            {
                SaverHost.Run(args);
                return;
            }
            if (mode == "/c" || mode == "-c")
            {
                SaverHost.Run(args);
                return;
            }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new TrayContext());
        }
    }
}
