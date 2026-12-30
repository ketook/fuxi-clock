using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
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

        [StructLayout(LayoutKind.Sequential)]
        public struct POINT { public int X; public int Y; }

        [StructLayout(LayoutKind.Sequential)]
        public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

        [DllImport("user32.dll")]
        public static extern bool GetCursorPos(out POINT lpPoint);

        [DllImport("user32.dll")]
        public static extern short GetAsyncKeyState(int vKey);

        [DllImport("user32.dll")]
        public static extern bool GetClientRect(IntPtr hWnd, out RECT lpRect);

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
        // 不同用途（桌面壁纸 / 屏保 / 预览）使用各自独立的 WebView2 用户数据目录，
        // 避免多个进程（尤其是屏保由系统启动、壁纸由用户启动）共享同一目录时出现 0x8007139F。
        public static string UserDataDir(string mode)
        {
            string safe = string.IsNullOrEmpty(mode) ? "Wallpaper" : mode;
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "FuxiClock", "WebView2_" + safe);
            Directory.CreateDirectory(dir);
            return dir;
        }
    }

    internal static class WebHelper
    {
        private static readonly Dictionary<string, Task<CoreWebView2Environment>> envTasks = new Dictionary<string, Task<CoreWebView2Environment>>();
        private static readonly object envLock = new object();
        private static bool errorShown;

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

        // 同一进程内（多显示器壁纸窗口）共用同一个 WebView2 环境，避免并发重复创建
        private static Task<CoreWebView2Environment> GetEnvironmentAsync(string mode)
        {
            lock (envLock)
            {
                Task<CoreWebView2Environment> t;
                if (!envTasks.TryGetValue(mode, out t) || t.IsFaulted || t.IsCanceled)
                {
                    string udf = AppPaths.UserDataDir(mode);
                    t = CoreWebView2Environment.CreateAsync(null, udf, null);
                    envTasks[mode] = t;
                }
                return t;
            }
        }

        private static void ResetEnvironment(string mode)
        {
            lock (envLock) { envTasks.Remove(mode); }
        }

        private const int E_ABORT = unchecked((int)0x80004004);

        private static bool IsAbort(Exception ex)
        {
            if (ex is ObjectDisposedException) return true;
            var h = ex.HResult;
            if (h == E_ABORT || h == unchecked((int)0x80070005)) return true; // E_ABORT / 中断
            if (ex.InnerException != null) return IsAbort(ex.InnerException);
            return false;
        }

        private static void Log(Exception ex)
        {
            try
            {
                string f = Path.Combine(AppPaths.UserDataDir("Wallpaper"), "..", "error.log");
                File.AppendAllText(f, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + " " + ex + "\n\n");
            }
            catch { }
        }

        public static async void Load(WebView2 web, Form owner, bool wallpaper = false, string mode = null)
        {
            if (string.IsNullOrEmpty(mode)) mode = wallpaper ? "Wallpaper" : "Saver";
            Exception last = null;
            for (int attempt = 0; attempt < 3; attempt++)
            {
                if (owner == null || owner.IsDisposed || web == null || web.IsDisposed) return;
                try
                {
                    CoreWebView2Environment env;
                    try
                    {
                        env = await GetEnvironmentAsync(mode);
                    }
                    catch
                    {
                        ResetEnvironment(mode);
                        string udf = AppPaths.UserDataDir(mode + "_" + Process.GetCurrentProcess().Id);
                        env = await CoreWebView2Environment.CreateAsync(null, udf, null);
                    }
                    if (owner.IsDisposed || web.IsDisposed) return;
                    await web.EnsureCoreWebView2Async(env);
                    if (owner.IsDisposed || web.IsDisposed) return;
                    ApplySettings(web);
                    if (File.Exists(AppPaths.IndexPath))
                    {
                        string url = new Uri(AppPaths.IndexPath).AbsoluteUri + (wallpaper ? "?wallpaper=1&win=1" : "");
                        web.CoreWebView2.Navigate(url);
                    }
                    return;
                }
                catch (Exception ex)
                {
                    last = ex;
                    if (owner.IsDisposed || web.IsDisposed) return; // 窗口已关闭，静默结束
                    // E_ABORT 多为运行时更新/休眠唤醒导致的瞬时中断，静默重试；弹窗只会干扰桌面
                    ResetEnvironment(mode);
                    await Task.Delay(600 * (attempt + 1));
                }
            }
            Log(last);
            ReportError(last);
        }

        private static void ReportError(Exception ex)
        {
            if (errorShown || ex == null || IsAbort(ex)) return;
            errorShown = true;
            bool missing = false;
            try { CoreWebView2Environment.GetAvailableBrowserVersionString(); }
            catch { missing = true; }
            string msg;
            if (missing)
            {
                msg = "伏羲钟需要 Microsoft Edge WebView2 运行时。\n\n" +
                      "请先安装 WebView2 运行时（Windows 11 通常已自带），安装后重新打开伏羲钟：\n" +
                      "https://go.microsoft.com/fwlink/p/?LinkId=2124703";
            }
            else
            {
                msg = "伏羲钟界面加载失败。\n\n" +
                      "请退出伏羲钟后重新打开；若仍失败，可重新运行安装包覆盖安装。\n\n" +
                      "错误信息：" + ex.Message;
            }
            MessageBox.Show(msg, "伏羲钟", MessageBoxButtons.OK, MessageBoxIcon.Error);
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
                WebHelper.Load(web, this, true, "Wallpaper");
            };
        }

        protected override bool ShowWithoutActivation => true;

        public void ReloadPage() { try { web.Reload(); } catch { } }
        public void LoadPage() { WebHelper.Load(web, this, true, "Wallpaper"); }
    }

    // ---------------- 屏保宿主 ----------------
    internal class SaverWindow : Form
    {
        private readonly WebView2 web = new WebView2();
        private readonly bool preview;
        private readonly string mode;

        public SaverWindow(Rectangle bounds, bool preview, IntPtr parentHwnd = default, string mode = "Saver")
        {
            this.preview = preview;
            this.mode = string.IsNullOrEmpty(mode) ? "Saver" : mode;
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
            // 仅在本窗口使用透明光标，绝不调用全局 ShowCursor(false)，避免多屏光标计数失衡
            var blank = BlankCursor();
            Cursor = blank;
            web.Cursor = blank;
            Shown += (s, e) =>
            {
                if (parentHwnd != IntPtr.Zero)
                {
                    NativeMethods.SetParent(Handle, parentHwnd);
                }
                WebHelper.Load(web, this, false, mode);
            };
            MouseMove += (s, e) => { if (!preview) SaverHost.ExitAll(); };
            MouseDown += (s, e) => { if (!preview) SaverHost.ExitAll(); };
            KeyDown += (s, e) => { if (!preview) SaverHost.ExitAll(); };
        }

        private static Cursor blankCursor;
        private static Cursor BlankCursor()
        {
            if (blankCursor != null) return blankCursor;
            using (var bmp = new Bitmap(1, 1))
            {
                bmp.SetPixel(0, 0, Color.Transparent);
                blankCursor = new Cursor(bmp.GetHicon());
            }
            return blankCursor;
        }

        protected override bool ShowWithoutActivation => preview;
    }

    internal static class SaverHost
    {
        private static readonly List<Form> windows = new List<Form>();
        private static bool exiting;
        private static DateTime started = DateTime.MinValue;
        private static Timer wakeTimer;
        private static System.Drawing.Point lastCursor;
        private static DateTime wakeStart = DateTime.MinValue;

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
                // 屏保预览：作为父窗口子控件显示，按系统预览框实际客户区尺寸渲染
                if (parent != IntPtr.Zero)
                {
                    Rectangle r = new Rectangle(0, 0, 800, 450);
                    NativeMethods.RECT rc;
                    if (NativeMethods.GetClientRect(parent, out rc))
                    {
                        int w = rc.Right - rc.Left, h = rc.Bottom - rc.Top;
                        if (w > 0 && h > 0) r = new Rectangle(0, 0, w, h);
                    }
                    var f = new SaverWindow(r, true, parent, "Preview");
                    f.Show();
                    Application.Run(f);
                    return;
                }
                // 无父窗口时直接全屏预览
            }
            foreach (Screen screen in Screen.AllScreens)
            {
                var f = new SaverWindow(screen.Bounds, false, IntPtr.Zero, "Saver");
                windows.Add(f);
                f.Show();
            }
            if (windows.Count > 0) windows[0].Activate();
            Application.AddMessageFilter(new ExitMessageFilter());
            StartWakeWatch();
            Application.Run(new ApplicationContext());
        }

        /// <summary>
        /// 系统屏保唤醒监听：WebView2 的子窗口会截获鼠标消息，WinForms 顶层窗口收不到
        /// WM_MOUSEMOVE，因此直接用 GetCursorPos / GetAsyncKeyState 轮询任意输入，
        /// 与系统自带屏保的唤醒方式一致。
        /// </summary>
        private static void StartWakeWatch()
        {
            NativeMethods.POINT p;
            if (NativeMethods.GetCursorPos(out p)) lastCursor = new System.Drawing.Point(p.X, p.Y);
            wakeStart = DateTime.Now;
            wakeTimer = new Timer { Interval = 80 };
            wakeTimer.Tick += (s, e) =>
            {
                if (exiting) { wakeTimer.Stop(); return; }
                NativeMethods.POINT q;
                if (NativeMethods.GetCursorPos(out q))
                {
                    if (Math.Abs(q.X - lastCursor.X) > 2 || Math.Abs(q.Y - lastCursor.Y) > 2)
                    {
                        ExitAll();
                        return;
                    }
                    lastCursor = new System.Drawing.Point(q.X, q.Y);
                }
                if ((DateTime.Now - wakeStart).TotalMilliseconds > 1200)
                {
                    for (int k = 0x01; k <= 0xFE; k++)
                    {
                        if ((NativeMethods.GetAsyncKeyState(k) & 0x8000) != 0)
                        {
                            ExitAll();
                            return;
                        }
                    }
                }
            };
            wakeTimer.Start();
        }

        public static void ExitAll()
        {
            if (exiting) return;
            if ((DateTime.Now - started).TotalMilliseconds < 600) return; // 防止启动瞬间误触退出
            exiting = true;
            if (wakeTimer != null) { wakeTimer.Stop(); wakeTimer.Dispose(); wakeTimer = null; }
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
                    ExitAll();
                    return false;
                }
                return false;
            }
        }
    }

    // ---------------- 关于窗口 ----------------
    internal class AboutForm : Form
    {
        private const string SiteUrl = "https://www.fuxiclock.com";

        private static void OpenSite()
        {
            try { Process.Start(new ProcessStartInfo(SiteUrl) { UseShellExecute = true }); } catch { }
        }

        public AboutForm()
        {
            Text = "关于伏羲钟";
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            MinimizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(450, 300);
            BackColor = Color.FromArgb(18, 26, 32);
            ForeColor = Color.FromArgb(244, 243, 239);
            Font = new Font("Microsoft YaHei UI", 9.5f);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            var title = new Label
            {
                Text = "伏羲钟 · 望舒月鉴",
                Font = new Font("Microsoft YaHei UI", 16f, FontStyle.Bold),
                ForeColor = Color.FromArgb(216, 181, 106),
                AutoSize = true, Location = new Point(28, 22)
            };
            var ver = new Label
            {
                Text = "版本 1.0.0 · 动态桌面与屏保",
                ForeColor = Color.FromArgb(163, 177, 186),
                AutoSize = true, Location = new Point(31, 62)
            };
            var desc = new Label
            {
                Text = "依张远山《伏羲之道》伏羲卦序复原的先天六十四卦历法钟：\n六十四卦值日、二十四节气、七十二候、真实月相。",
                AutoSize = true, Location = new Point(31, 96)
            };
            var siteCap = new Label
            {
                Text = "官方网站",
                ForeColor = Color.FromArgb(163, 177, 186),
                AutoSize = true, Location = new Point(31, 150)
            };
            var link = new LinkLabel
            {
                Text = SiteUrl,
                LinkColor = Color.FromArgb(216, 181, 106),
                ActiveLinkColor = Color.White,
                LinkBehavior = LinkBehavior.HoverUnderline,
                AutoSize = true, Location = new Point(31, 172)
            };
            link.LinkClicked += (s, e) => OpenSite();
            var copy = new Label
            {
                Text = "© 2026 可途科技 保留所有权利",
                ForeColor = Color.FromArgb(110, 124, 134),
                AutoSize = true, Location = new Point(31, 212)
            };
            var visit = new Button
            {
                Text = "访问官方网站", Size = new Size(132, 32), Location = new Point(31, 246),
                FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(59, 110, 104), ForeColor = Color.White
            };
            visit.FlatAppearance.BorderSize = 0;
            visit.Click += (s, e) => OpenSite();
            var close = new Button
            {
                Text = "关闭", Size = new Size(88, 32), Location = new Point(332, 246), DialogResult = DialogResult.OK
            };
            AcceptButton = close;
            CancelButton = close;
            Controls.AddRange(new Control[] { title, ver, desc, siteCap, link, copy, visit, close });
        }
    }

    // ---------------- 托盘主程序 ----------------
    internal class TrayContext : ApplicationContext
    {
        private readonly NotifyIcon tray;
        private readonly List<WallpaperForm> windows = new List<WallpaperForm>();
        private readonly ToolStripMenuItem wallpaperItem;
        private bool visible = true;
        private TaskbarWatcher taskbarWatcher;

        public TrayContext()
        {
            Icon appIcon = null;
            try { appIcon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            tray = new NotifyIcon
            {
                Icon = appIcon ?? SystemIcons.Application,
                Text = "伏羲钟 · 动态桌面",
                Visible = true
            };
            var menu = new ContextMenuStrip();
            wallpaperItem = new ToolStripMenuItem("隐藏桌面动态壁纸", null, (s, e) => ToggleWallpaper());
            menu.Items.Add(wallpaperItem);
            menu.Opening += (s, e) => wallpaperItem.Text = visible ? "隐藏桌面动态壁纸" : "显示桌面动态壁纸";
            taskbarWatcher = new TaskbarWatcher(() => tray.Visible = true);
            menu.Items.Add("刷新壁纸", null, (s, e) => ReloadWallpaper());
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("预览屏保", null, (s, e) => LaunchSelf("/s"));
            menu.Items.Add("屏保设置…", null, (s, e) => OpenSaverSettings());
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("关于伏羲钟…", null, (s, e) => { using (var dlg = new AboutForm()) dlg.ShowDialog(); });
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
            wallpaperItem.Text = visible ? "隐藏桌面动态壁纸" : "显示桌面动态壁纸";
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
            taskbarWatcher?.Dispose();
            Application.Exit();
        }
    }

    /// <summary>Explorer 重启后 Windows 重建任务栏，需重新注册托盘图标。</summary>
    internal sealed class TaskbarWatcher : NativeWindow, IDisposable
    {
        private static readonly int WM_TASKBARCREATED = RegisterWindowMessage("TaskbarCreated");
        private readonly Action onCreated;

        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        private static extern int RegisterWindowMessage(string lpString);

        public TaskbarWatcher(Action onCreated)
        {
            this.onCreated = onCreated;
            CreateHandle(new CreateParams { Caption = "FuxiClockTaskbarWatcher" });
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == WM_TASKBARCREATED) onCreated();
            base.WndProc(ref m);
        }

        public void Dispose() { try { DestroyHandle(); } catch { } }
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
                MessageBox.Show(
                    "伏羲钟屏保无需额外设置：\n时间、节气、卦象与月相随系统时间实时更新。\n\n官方网站：https://www.fuxiclock.com",
                    "伏羲钟屏保设置", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new TrayContext());
        }
    }
}
