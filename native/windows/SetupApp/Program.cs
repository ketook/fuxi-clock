using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

namespace FuxiSetup
{
    internal static class Program
    {
        private const string AppName = "伏羲钟";
        private const string Version = "1.0.0";
        private const string Wv2ClientId = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";

        private static string DestDir
        {
            get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "FuxiClock"); }
        }

        private static string LocalDir
        {
            get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "FuxiClock"); }
        }

        [STAThread]
        private static int Main(string[] args)
        {
            try
            {
                bool uninstall = false;
                foreach (var a in args)
                {
                    if (string.Equals(a, "/uninstall", StringComparison.OrdinalIgnoreCase) ||
                        string.Equals(a, "--uninstall", StringComparison.OrdinalIgnoreCase))
                    {
                        uninstall = true;
                    }
                }
                if (uninstall)
                {
                    Uninstall();
                    return 0;
                }
                Install();
                return 0;
            }
            catch (Exception ex)
            {
                MessageBox.Show("伏羲钟安装失败：\n\n" + ex.Message, "伏羲钟安装程序",
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
        }

        // ---------------- 安装 ----------------
        private static void Install()
        {
            string src = AppContext.BaseDirectory.TrimEnd('\\', '/');
            string srcExe = Path.Combine(src, "FuxiClock.exe");
            if (!File.Exists(srcExe))
            {
                throw new Exception("安装文件不完整：找不到 FuxiClock.exe。\n请重新下载安装包后再试。");
            }

            string dest = DestDir;
            Directory.CreateDirectory(dest);

            // 覆盖安装前先结束正在运行的壁纸/屏保进程，释放文件占用
            KillRunning();

            CopyRetry(srcExe, Path.Combine(dest, "FuxiClock.exe"));
            CopyRetry(srcExe, Path.Combine(dest, "FuxiClock.scr"));

            string srcWeb = Path.Combine(src, "web");
            string destWeb = Path.Combine(dest, "web");
            if (Directory.Exists(srcWeb))
            {
                if (Directory.Exists(destWeb))
                {
                    try { Directory.Delete(destWeb, true); } catch { }
                }
                CopyDir(srcWeb, destWeb);
            }

            // 开机启动 + 开始菜单快捷方式
            string exePath = Path.Combine(dest, "FuxiClock.exe");
            try
            {
                CreateShortcut(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup), AppName + ".lnk"), exePath, dest);
            }
            catch { }
            try
            {
                CreateShortcut(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), AppName + ".lnk"), exePath, dest);
            }
            catch { }

            // 注册系统屏保
            using (var key = Registry.CurrentUser.CreateSubKey(@"Control Panel\Desktop"))
            {
                if (key != null)
                {
                    key.SetValue("SCRNSAVE.EXE", Path.Combine(dest, "FuxiClock.scr"), RegistryValueKind.String);
                    key.SetValue("ScreenSaveActive", "1", RegistryValueKind.String);
                    // 唤醒时直接回到桌面，无需按 Ctrl+Alt+Del 登录
                    key.SetValue("ScreenSaverIsSecure", "0", RegistryValueKind.String);
                }
            }

            // 放置卸载程序副本（本安装程序自身，带 /uninstall 参数运行）
            Directory.CreateDirectory(LocalDir);
            string uninstaller = Path.Combine(LocalDir, "uninstall.exe");
            string self = Environment.ProcessPath;
            if (string.IsNullOrEmpty(self)) self = Assembly.GetExecutingAssembly().Location;
            try
            {
                if (!string.IsNullOrEmpty(self) && File.Exists(self) &&
                    !string.Equals(Path.GetFullPath(self), Path.GetFullPath(uninstaller), StringComparison.OrdinalIgnoreCase))
                {
                    CopyRetry(self, uninstaller);
                }
            }
            catch { }
            try
            {
                string oldCmd = Path.Combine(LocalDir, "uninstall.cmd");
                if (File.Exists(oldCmd)) File.Delete(oldCmd);
            }
            catch { }

            // 写入「应用和功能」卸载信息
            using (var uk = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\FuxiClock"))
            {
                if (uk != null)
                {
                    uk.SetValue("DisplayName", "伏羲钟 · 动态桌面与屏保", RegistryValueKind.String);
                    uk.SetValue("DisplayVersion", Version, RegistryValueKind.String);
                    uk.SetValue("Publisher", "可途科技", RegistryValueKind.String);
                    uk.SetValue("DisplayIcon", exePath, RegistryValueKind.String);
                    uk.SetValue("InstallLocation", dest, RegistryValueKind.String);
                    uk.SetValue("UninstallString", "\"" + uninstaller + "\" /uninstall", RegistryValueKind.String);
                    uk.SetValue("NoModify", 1, RegistryValueKind.DWord);
                    uk.SetValue("NoRepair", 1, RegistryValueKind.DWord);
                }
            }

            // 确保系统已安装 WebView2 运行时（旧版 Win10 / LTSC 可能没有）
            EnsureWebView2(src);

            // 安装程序以管理员身份运行，托盘程序须以普通用户身份启动，
            // 否则 WebView2 在管理员/普通权限混用时会报 0x8007139F。
            // 不使用 explorer.exe 启动（会弹出资源管理器窗口并发出导航提示音），
            // 而是复制当前桌面用户的令牌直接创建进程。
            LaunchAsUser(exePath, dest);
        }

        private static bool HasWebView2()
        {
            foreach (var root in new[] { RegistryHive.LocalMachine, RegistryHive.CurrentUser })
            {
                foreach (var view in new[] { RegistryView.Registry64, RegistryView.Registry32 })
                {
                    try
                    {
                        using (var baseKey = RegistryKey.OpenBaseKey(root, view))
                        using (var k = baseKey.OpenSubKey(@"SOFTWARE\Microsoft\EdgeUpdate\Clients\" + Wv2ClientId))
                        {
                            var pv = k != null ? k.GetValue("pv") as string : null;
                            if (!string.IsNullOrEmpty(pv) && pv != "0.0.0.0") return true;
                        }
                    }
                    catch { }
                }
            }
            return false;
        }

        private static void EnsureWebView2(string src)
        {
            if (HasWebView2()) return;
            string boot = Path.Combine(src, "MicrosoftEdgeWebview2Setup.exe");
            if (File.Exists(boot))
            {
                try
                {
                    using (var p = Process.Start(new ProcessStartInfo(boot, "/silent /install")
                    {
                        UseShellExecute = false,
                        CreateNoWindow = true
                    }))
                    {
                        if (p != null) p.WaitForExit(180000);
                    }
                }
                catch { }
            }
            if (HasWebView2()) return;
            try { Process.Start(new ProcessStartInfo("https://go.microsoft.com/fwlink/p/?LinkId=2124703") { UseShellExecute = true }); } catch { }
            MessageBox.Show(
                "未能自动安装 Microsoft Edge WebView2 运行时。\n\n" +
                "已为你打开下载页面，请下载并安装 WebView2 运行时后重启电脑，伏羲钟即可正常显示。",
                "伏羲钟", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }

        [StructLayout(LayoutKind.Sequential)]
        private struct STARTUPINFO
        {
            public int cb; public IntPtr lpReserved; public IntPtr lpDesktop; public IntPtr lpTitle;
            public int dwX; public int dwY; public int dwXSize; public int dwYSize;
            public int dwXCountChars; public int dwYCountChars; public int dwFillAttribute;
            public int dwFlags; public short wShowWindow; public short cbReserved2;
            public IntPtr lpReserved2; public IntPtr hStdInput; public IntPtr hStdOutput; public IntPtr hStdError;
        }
        [StructLayout(LayoutKind.Sequential)]
        private struct PROCESS_INFORMATION
        {
            public IntPtr hProcess; public IntPtr hThread; public int dwProcessId; public int dwThreadId;
        }
        [DllImport("kernel32.dll")] private static extern bool CloseHandle(IntPtr h);
        [DllImport("advapi32.dll", SetLastError = true)]
        private static extern bool OpenProcessToken(IntPtr hProcess, uint desiredAccess, out IntPtr tokenHandle);
        [DllImport("advapi32.dll", SetLastError = true)]
        private static extern bool DuplicateTokenEx(IntPtr hExistingToken, uint desiredAccess, IntPtr tokenAttributes,
            int impersonationLevel, int tokenType, out IntPtr newToken);
        [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern bool CreateProcessWithTokenW(IntPtr hToken, uint dwLogonFlags, string lpApplicationName,
            string lpCommandLine, uint dwCreationFlags, IntPtr lpEnvironment, string lpCurrentDirectory,
            ref STARTUPINFO lpStartupInfo, out PROCESS_INFORMATION lpProcessInformation);

        private static void LaunchAsUser(string exePath, string workDir)
        {
            // 从当前会话的 explorer.exe 复制普通用户令牌，直接创建进程：
            // 既脱离管理员权限，又不弹资源管理器窗口、不产生系统提示音。
            try
            {
                foreach (var shell in Process.GetProcessesByName("explorer"))
                {
                    IntPtr proc = shell.Handle, token = IntPtr.Zero, dup = IntPtr.Zero;
                    try
                    {
                        if (!OpenProcessToken(proc, 0x0001 | 0x0002 | 0x0008, out token)) continue;
                        if (!DuplicateTokenEx(token, 0x0001 | 0x0002 | 0x0008 | 0x0040, IntPtr.Zero, 2, 1, out dup)) continue;
                        var si = new STARTUPINFO { cb = Marshal.SizeOf(typeof(STARTUPINFO)) };
                        PROCESS_INFORMATION pi;
                        if (CreateProcessWithTokenW(dup, 1, exePath, null, 0, IntPtr.Zero, workDir, ref si, out pi))
                        {
                            CloseHandle(pi.hProcess);
                            CloseHandle(pi.hThread);
                            return;
                        }
                    }
                    finally
                    {
                        if (dup != IntPtr.Zero) CloseHandle(dup);
                        if (token != IntPtr.Zero) CloseHandle(token);
                    }
                }
            }
            catch { }
            try { Process.Start(new ProcessStartInfo(exePath) { WorkingDirectory = workDir, UseShellExecute = true }); } catch { }
        }

        // ---------------- 卸载 ----------------
        private static void Uninstall()
        {
            KillRunning();

            string dest = DestDir;
            string local = LocalDir;

            try
            {
                string[] lnks =
                {
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup), AppName + ".lnk"),
                    Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), AppName + ".lnk")
                };
                foreach (var f in lnks)
                {
                    if (File.Exists(f)) File.Delete(f);
                }
            }
            catch { }

            try
            {
                using (var key = Registry.CurrentUser.OpenSubKey(@"Control Panel\Desktop", true))
                {
                    if (key != null)
                    {
                        string cur = key.GetValue("SCRNSAVE.EXE") as string;
                        if (!string.IsNullOrEmpty(cur) && cur.IndexOf("FuxiClock", StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            key.DeleteValue("SCRNSAVE.EXE", false);
                        }
                    }
                }
            }
            catch { }

            try
            {
                Registry.CurrentUser.DeleteSubKeyTree(@"Software\Microsoft\Windows\CurrentVersion\Uninstall\FuxiClock", false);
            }
            catch { }

            try
            {
                if (Directory.Exists(dest))
                {
                    foreach (var f in Directory.GetFiles(dest, "*", SearchOption.AllDirectories))
                    {
                        try { File.SetAttributes(f, FileAttributes.Normal); } catch { }
                    }
                    Directory.Delete(dest, true);
                }
            }
            catch { }

            // 自身位于 %LOCALAPPDATA%\FuxiClock，运行中无法直接删除，交后台命令延迟清理
            try
            {
                string self = Environment.ProcessPath;
                string cmd = "/c ping 127.0.0.1 -n 3 >nul & ";
                if (!string.IsNullOrEmpty(self)) cmd += "del /f /q \"" + self + "\" & ";
                cmd += "rmdir /s /q \"" + local + "\"";
                Process.Start(new ProcessStartInfo("cmd.exe", cmd)
                {
                    CreateNoWindow = true,
                    UseShellExecute = false,
                    WindowStyle = ProcessWindowStyle.Hidden
                });
            }
            catch { }

            MessageBox.Show("伏羲钟已卸载。", "伏羲钟", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }

        // ---------------- 工具 ----------------
        private static void KillRunning()
        {
            foreach (var p in Process.GetProcessesByName("FuxiClock"))
            {
                try
                {
                    p.Kill();
                    p.WaitForExit(3000);
                }
                catch { }
            }
        }

        private static void CopyRetry(string src, string dst)
        {
            Exception last = null;
            for (int i = 0; i < 4; i++)
            {
                try
                {
                    File.Copy(src, dst, true);
                    return;
                }
                catch (Exception ex)
                {
                    last = ex;
                    System.Threading.Thread.Sleep(400);
                }
            }
            throw new Exception("无法写入文件：" + dst + "\n" + (last != null ? last.Message : ""));
        }

        private static void CopyDir(string src, string dst)
        {
            Directory.CreateDirectory(dst);
            foreach (var dir in Directory.GetDirectories(src, "*", SearchOption.AllDirectories))
            {
                string rel = dir.Substring(src.Length).TrimStart('\\', '/');
                Directory.CreateDirectory(Path.Combine(dst, rel));
            }
            foreach (var file in Directory.GetFiles(src, "*", SearchOption.AllDirectories))
            {
                string rel = file.Substring(src.Length).TrimStart('\\', '/');
                string target = Path.Combine(dst, rel);
                string parent = Path.GetDirectoryName(target);
                if (!string.IsNullOrEmpty(parent)) Directory.CreateDirectory(parent);
                File.Copy(file, target, true);
            }
        }

        private static void CreateShortcut(string lnkPath, string targetPath, string workDir)
        {
            Type shellType = Type.GetTypeFromProgID("WScript.Shell");
            if (shellType == null) return;
            object shell = Activator.CreateInstance(shellType);
            try
            {
                object lnk = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { lnkPath });
                Type lnkType = lnk.GetType();
                lnkType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, lnk, new object[] { targetPath });
                lnkType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, lnk, new object[] { workDir });
                lnkType.InvokeMember("Save", BindingFlags.InvokeMethod, null, lnk, null);
            }
            finally
            {
                try { System.Runtime.InteropServices.Marshal.FinalReleaseComObject(shell); } catch { }
            }
        }
    }
}
