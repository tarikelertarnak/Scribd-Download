// Scribd Download — native messaging host (Windows, .NET Framework 4.x)
// Developed by Tarık Eler (https://github.com/tarikelertarnak)
// Zero-touch updater: replaces the unpacked extension files on disk so the
// browser can reload itself without the user touching Downloads or extensions.
using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using Microsoft.Win32;

namespace ScribdUpdater
{
    internal static class Program
    {
        const string HOST = "com.tarikelertarnak.scribdupdate";
        // ponytail: sabit Chrome ID — manifest.json "key" alanından türetilir (SHA256(base64 DER SPKI) ilk 16 bayt, a-p).
        const string CHROME_ID = "jjmjilkceaeooealhkafcgkpdkgbjlcg";
        const string NATIVE_HOST = "com.tarikelertarnak.scribdupdate";
        const string FF_ID = "scribd-download@tarikeler.dev";
        const string HOST_VERSION = "3.0";
        static readonly JavaScriptSerializer Json = new JavaScriptSerializer();

        // ponytail: System.IO.Compression.ZipFile yoksa (Framework 4.5 öncesi)
        // minimal ZIP okuyucu kullanılır — release ZIP'ları store/deflate ikisini de taşır.
        static void ZipExtract(string zip, string dest)
        {
            try { System.IO.Compression.ZipFile.ExtractToDirectory(zip, dest); }
            catch (MissingMethodException) { ZipExtractManual(zip, dest); }
            catch (TypeInitializationException) { ZipExtractManual(zip, dest); }
            catch (PlatformNotSupportedException) { ZipExtractManual(zip, dest); }
            catch (FileLoadException) { ZipExtractManual(zip, dest); }
        }
        static void ZipExtractManual(string zip, string dest)
        {
            using (var z = new ZipArchive(File.OpenRead(zip), ZipArchiveMode.Read))
            {
                foreach (var e in z.Entries)
                {
                    var target = Path.Combine(dest, e.FullName.Replace('/', '\\'));
                    if (string.IsNullOrEmpty(e.Name)) { Directory.CreateDirectory(target); continue; }
                    Directory.CreateDirectory(Path.GetDirectoryName(target));
                    using (var s = e.Open())
                    using (var f = File.Create(target)) s.CopyTo(f);
                }
            }
        }


        static int Main(string[] args)
        {
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12 | SecurityProtocolType.Tls;
            try
            {
                if (args.Length > 0 && args[0] == "--install") { Install(Console.Out); return 0; }
                using (var stdin = Console.OpenStandardInput())
                using (var stdout = Console.OpenStandardOutput())
                {
                    while (true)
                    {
                        var lenBuf = new byte[4];
                        int read = 0;
                        while (read < 4) { int n = stdin.Read(lenBuf, read, 4 - read); if (n <= 0) return 0; read += n; }
                        int length = BitConverter.ToInt32(lenBuf, 0);
                        if (length <= 0 || length > 8 * 1024 * 1024) return 0;
                        var buf = new byte[length];
                        read = 0;
                        while (read < length) { int n = stdin.Read(buf, read, length - read); if (n <= 0) return 0; read += n; }
                        var req = Json.Deserialize<Dictionary<string, object>>(Encoding.UTF8.GetString(buf)) ?? new Dictionary<string, object>();
                        var res = Handle(req);
                        var data = Encoding.UTF8.GetBytes(Json.Serialize(res));
                        stdout.Write(BitConverter.GetBytes(data.Length), 0, 4);
                        stdout.Write(data, 0, data.Length);
                        stdout.Flush();
                        // ponytail: host cikarsa Chrome sendNativeMessage callback'ini
                        // teslim etmeden kapatir; stdin kapanana kadar ayakta kal.
                    }
                }
            }
            catch (Exception ex)
            {
                try { Console.Error.WriteLine(ex.ToString()); } catch { }
                return 1;
            }
        }

        static string Str(Dictionary<string, object> d, string key)
        {
            object v; return d != null && d.TryGetValue(key, out v) && v != null ? Convert.ToString(v) : "";
        }

        static Dictionary<string, object> Handle(Dictionary<string, object> req)
        {
            var type = Str(req, "type");
            try
            {
                if (type == "ping" || type == "status")
                {
                    return new Dictionary<string, object> {
                        { "ok", true }, { "hostVersion", HOST_VERSION },
                        { "paths", FindTargets() }
                    };
                }
                if (type == "install") { Install(TextWriter.Null); return new Dictionary<string, object> { { "ok", true } }; }
                if (type == "update") return Update(req);
                return new Dictionary<string, object> { { "ok", false }, { "error", "unknown type: " + type } };
            }
            catch (Exception ex)
            {
                return new Dictionary<string, object> { { "ok", false }, { "error", ex.Message } };
            }
        }

        static Dictionary<string, object> Update(Dictionary<string, object> req)
        {
            var zipUrl = Str(req, "zipUrl");
            var version = Str(req, "version");
            // ponytail: HTTPS (GitHub release) veya yerel test/air-gapped HTTP.
            if (!zipUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase) &&
                !zipUrl.StartsWith("http://127.0.0.1:", StringComparison.OrdinalIgnoreCase) &&
                !zipUrl.StartsWith("http://localhost:", StringComparison.OrdinalIgnoreCase))
                return new Dictionary<string, object> { { "ok", false }, { "error", "invalid zipUrl" } };

            var targets = FindTargets();
            if (targets.Count == 0)
                return new Dictionary<string, object> { { "ok", false }, { "error", "no installed unpacked extension found" } };

            var root = Path.Combine(Path.GetTempPath(), "scribd-updater");
            Directory.CreateDirectory(root);
            var zip = Path.Combine(root, "v" + Sanitize(version) + ".zip");
            var stage = Path.Combine(root, "stage-" + Sanitize(version));
            using (var wc = new WebClient()) wc.DownloadFile(zipUrl, zip);
            if (new FileInfo(zip).Length < 1024) throw new Exception("downloaded ZIP is too small");

            SafeDelete(stage);
            Directory.CreateDirectory(stage);
            ZipExtract(zip, stage);

            // GitHub release zips may contain a single top-level folder; flatten it.
            var entries = Directory.GetFileSystemEntries(stage);
            if (entries.Length == 1 && Directory.Exists(entries[0]))
            {
                var inner = entries[0];
                foreach (var e in Directory.GetFileSystemEntries(inner))
                    Directory.Move(e, Path.Combine(stage, Path.GetFileName(e)));
                Directory.Delete(inner);
            }
            // Validate that this is actually our extension.
            if (!File.Exists(Path.Combine(stage, "manifest.json")))
                return new Dictionary<string, object> { { "ok", false }, { "error", "manifest.json missing from ZIP" } };
            var m = Json.Deserialize<Dictionary<string, object>>(File.ReadAllText(Path.Combine(stage, "manifest.json")));
            if (m == null || !Str(m, "name").Contains("Scribd Download"))
                return new Dictionary<string, object> { { "ok", false }, { "error", "ZIP is not Scribd Download" } };

            var installed = new List<string>();
            foreach (var dir in targets)
            {
                try
                {
                    // ponytail: ScribdUpdater.exe kendi dizininde çalışır; kendini silmez.
                    var selfDir = Path.GetDirectoryName(System.Reflection.Assembly.GetExecutingAssembly().Location);
                    if (string.Equals(Path.GetFullPath(dir).TrimEnd('\\'), Path.GetFullPath(selfDir).TrimEnd('\\'), StringComparison.OrdinalIgnoreCase))
                    {
                        foreach (var f in Directory.GetFiles(stage, "*", SearchOption.AllDirectories))
                        {
                            var rel = f.Substring(stage.Length).TrimStart('\\', '/');
                            if (rel.StartsWith("native-host", StringComparison.OrdinalIgnoreCase)) continue;
                            var target = Path.Combine(dir, rel.Replace('/', '\\'));
                            Directory.CreateDirectory(Path.GetDirectoryName(target));
                            File.Copy(f, target, true);
                        }
                    }
                    else CopyOver(stage, dir);
                    installed.Add(dir);
                }
                catch (Exception ex)
                {
                    installed.Add("ERR " + dir + ": " + ex.Message);
                }
            }
            File.WriteAllText(Path.Combine(root, "last-install.json"), Json.Serialize(new Dictionary<string, object> {
                { "version", version }, { "at", DateTime.UtcNow.ToString("o") }, { "installed", installed }
            }));
            return new Dictionary<string, object> {
                { "ok", installed.Count > 0 && !installed[0].StartsWith("ERR ") },
                { "version", version }, { "installed", installed }
            };
        }

        static string Sanitize(string s)
        {
            return new string((s ?? "unknown").Select(c => char.IsLetterOrDigit(c) || c == '.' || c == '-' ? c : '_').ToArray());
        }

        static void SafeDelete(string path)
        {
            for (int i = 0; i < 5; i++)
            {
                try
                {
                    if (Directory.Exists(path)) Directory.Delete(path, true);
                    else if (File.Exists(path)) File.Delete(path);
                    return;
                }
                catch { Thread.Sleep(200); }
            }
        }

        static void CopyOver(string src, string dst)
        {
            Directory.CreateDirectory(dst);
            // Remove stale files (old engines / removed scripts) before copying.
            foreach (var f in Directory.GetFiles(dst)) { for (int i = 0; i < 5; i++) { try { File.Delete(f); break; } catch { Thread.Sleep(150); } } }
            foreach (var d in Directory.GetDirectories(dst)) SafeDelete(d);
            foreach (var f in Directory.GetFiles(src, "*", SearchOption.AllDirectories))
            {
                var rel = f.Substring(src.Length).TrimStart('\\', '/');
                var target = Path.Combine(dst, rel.Replace('/', '\\'));
                Directory.CreateDirectory(Path.GetDirectoryName(target));
                File.Copy(f, target, true);
            }
            foreach (var d in Directory.GetDirectories(src, "*", SearchOption.AllDirectories))
            {
                var rel = d.Substring(src.Length).TrimStart('\\', '/');
                Directory.CreateDirectory(Path.Combine(dst, rel.Replace('/', '\\')));
            }
        }

        static List<string> FindTargets()
        {
            var found = new List<string>();
            var explicitDir = Environment.GetEnvironmentVariable("SCRIBD_EXT_DIR");
            if (!string.IsNullOrEmpty(explicitDir) && IsValidExtensionDir(explicitDir)) found.Add(Path.GetFullPath(explicitDir));
            var local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            var roaming = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
            var chromeRoot = Path.Combine(local, "Google", "Chrome", "User Data");
            // ponytail: Chrome/Chromium profillerini hem standart User Data hem de
            // tester/alias user-data-dir'larinda ara; ID degil unpacked path yeterli.
            var profileRoots = new List<string> { chromeRoot };
            foreach (var extra in new[] {
                Path.Combine(local, "Chromium", "User Data"),
                Path.Combine(Path.GetTempPath(), "opencode")
            }) if (Directory.Exists(extra)) profileRoots.Add(extra);
            foreach (var root in profileRoots)
            {
                var profs = new List<string>(Directory.GetDirectories(root));
                foreach (var p in profs.ToArray())
                    if (Directory.Exists(Path.Combine(p, "Default"))) profs.Add(Path.Combine(p, "Default"));
                foreach (var prof in profs)
                foreach (var name in new[] { "Preferences", "Secure Preferences" })
                {
                    var pref = Path.Combine(prof, name);
                    if (!File.Exists(pref)) continue;
                    try
                    {
                        var j = Json.Deserialize<Dictionary<string, object>>(File.ReadAllText(pref));
                        var settings = Dict(Dict(j, "extensions"), "settings");
                        foreach (var prop in settings)
                        {
                            var ed = prop.Value as Dictionary<string, object>;
                            if (ed == null) continue;
                            var loc = ed.ContainsKey("location") ? Convert.ToInt32(ed["location"]) : -1;
                            var p = Str(ed, "path");
                            // location 4 = LOAD / 8 = UNPACKED (Chrome/Chromium)
                            if (loc != 4 && loc != 8) continue;
                            if (!IsValidExtensionDir(p)) continue;
                            var man = Dict(ed, "manifest");
                            var nm = Str(man, "name");
                            if (prop.Key != CHROME_ID && !nm.Contains("Scribd Download") &&
                                !p.Replace('\\','/').ToLowerInvariant().Contains("scribd")) continue;
                            if (!found.Contains(p, StringComparer.OrdinalIgnoreCase)) found.Add(Path.GetFullPath(p));
                        }
                    }
                    catch { }
                }
            }
            var ffRoot = Path.Combine(roaming, "Mozilla", "Firefox", "Profiles");
            if (Directory.Exists(ffRoot))
            {
                foreach (var prof in Directory.GetDirectories(ffRoot))
                {
                    var extJson = Path.Combine(prof, "extensions.json");
                    if (!File.Exists(extJson)) continue;
                    try
                    {
                        var j = Json.Deserialize<Dictionary<string, object>>(File.ReadAllText(extJson));
                        var addons = j["addons"] as ArrayList;
                        if (addons == null) continue;
                        foreach (var a in addons)
                        {
                            var ad = a as Dictionary<string, object>;
                            if (ad == null || Str(ad, "id") != FF_ID) continue;
                            var p = Str(ad, "path");
                            if (p.StartsWith("file:///", StringComparison.OrdinalIgnoreCase))
                                p = Uri.UnescapeDataString(new Uri(p).LocalPath);
                            if (IsValidExtensionDir(p) && !found.Contains(p, StringComparer.OrdinalIgnoreCase)) found.Add(p);
                        }
                    }
                    catch { }
                }
            }
            return found;
        }

        static Dictionary<string, object> Dict(Dictionary<string, object> d, string key)
        {
            if (d == null) return new Dictionary<string, object>();
            object v; return d.TryGetValue(key, out v) ? (v as Dictionary<string, object> ?? new Dictionary<string, object>()) : new Dictionary<string, object>();
        }

        static bool IsValidExtensionDir(string p)
        {
            return !string.IsNullOrEmpty(p) && Directory.Exists(p) && File.Exists(Path.Combine(p, "manifest.json"));
        }

        static void Install(TextWriter log)
        {
            var exe = System.Reflection.Assembly.GetExecutingAssembly().Location;
            var chromeManifest = Path.Combine(Path.GetDirectoryName(exe), "chrome-host.json");
            var ffManifest = Path.Combine(Path.GetDirectoryName(exe), "firefox-host.json");
            File.WriteAllText(chromeManifest, Json.Serialize(new Dictionary<string, object> {
                { "name", HOST }, { "description", "Scribd Download automatic updater" },
                { "path", exe.Replace("\\", "\\\\") }, { "type", "stdio" },
                { "allowed_origins", new[] { "chrome-extension://" + CHROME_ID + "/" } }
            }), new UTF8Encoding(false));
            File.WriteAllText(ffManifest, Json.Serialize(new Dictionary<string, object> {
                { "name", HOST }, { "description", "Scribd Download automatic updater" },
                { "path", exe.Replace("\\", "\\\\") }, { "type", "stdio" },
                { "allowed_extensions", new[] { FF_ID } }
            }), new UTF8Encoding(false));

            using (var key = Registry.CurrentUser.CreateSubKey(@"Software\Google\Chrome\NativeMessagingHosts\" + HOST))
                key.SetValue("", chromeManifest, RegistryValueKind.String);
            var ffDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Mozilla", "Firefox", "NativeMessagingHosts");
            Directory.CreateDirectory(ffDir);
            File.Copy(ffManifest, Path.Combine(ffDir, HOST + ".json"), true);
            log.WriteLine("installed native host " + exe);
        }
    }
}
