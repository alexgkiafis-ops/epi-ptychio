/* What systemd-run does for tools/cap.sh on Linux, for Windows: runs a command in a job of its own, with a hard limit on the memory of everything it starts,
   and nothing of it stays behind when this program ends, however it ends. tools/cap.mjs builds it.

     cap.exe 2G [--life=1200] [--parent=1234] [--cores=0,1] [--peak=file] command arguments…

   life: seconds. parent: ends together with that process. cores: only on those processor threads. peak: a file that always holds the most memory so far, in MB.
   Windows counts the memory a program has asked for, not only what it has touched. Ends with the command's own code, 137 if it went over the limit, 124 if its time was up. */
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

static class Cap {
  [StructLayout(LayoutKind.Sequential)] struct Basic { public long ProcessTime, JobTime; public uint Flags; public UIntPtr MinSet, MaxSet; public uint Active; public UIntPtr Affinity; public uint Priority, Scheduling; }
  [StructLayout(LayoutKind.Sequential)] struct Io { public ulong A, B, C, D, E, F; }
  [StructLayout(LayoutKind.Sequential)] struct Limits { public Basic Basic; public Io Io; public UIntPtr ProcessMemory, JobMemory, PeakProcess, PeakJob; }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Startup {
    public int Size; public string Reserved, Desktop, Title; public int X, Y, W, H, CharsX, CharsY, Fill, Flags; public short Show, More; public IntPtr Reserved2, In, Out, Err; }
  [StructLayout(LayoutKind.Sequential)] struct Started { public IntPtr Process, Thread; public int Id, ThreadId; }

  [DllImport("kernel32", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr CreateJobObject(IntPtr security, string name);
  [DllImport("kernel32", SetLastError = true)] static extern bool SetInformationJobObject(IntPtr job, int kind, ref Limits limits, int size);
  [DllImport("kernel32", SetLastError = true)] static extern bool QueryInformationJobObject(IntPtr job, int kind, ref Limits limits, int size, IntPtr length);
  [DllImport("kernel32", SetLastError = true)] static extern bool AssignProcessToJobObject(IntPtr job, IntPtr process);
  [DllImport("kernel32")] static extern bool TerminateJobObject(IntPtr job, uint code);
  [DllImport("kernel32", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool CreateProcess(string app, StringBuilder line, IntPtr a, IntPtr b, bool inherit, uint flags, IntPtr env, string folder, ref Startup how, out Started what);
  [DllImport("kernel32")] static extern bool TerminateProcess(IntPtr process, uint code);
  [DllImport("kernel32")] static extern uint ResumeThread(IntPtr thread);
  [DllImport("kernel32")] static extern uint WaitForMultipleObjects(uint count, IntPtr[] handles, bool all, uint ms);
  [DllImport("kernel32")] static extern bool GetExitCodeProcess(IntPtr process, out uint code);
  [DllImport("kernel32")] static extern IntPtr OpenProcess(uint access, bool inherit, int id);
  [DllImport("kernel32")] static extern IntPtr GetStdHandle(int which);

  const int LIMITS = 9;
  const uint AFFINITY = 0x10, JOB_MEMORY = 0x200, KILL_ON_CLOSE = 0x2000, SUSPENDED = 4, SYNCHRONIZE = 0x100000;

  static int Fail(string what) { Console.Error.WriteLine("cap: " + what + " (" + Marshal.GetLastWin32Error() + ")"); return 125; }

  /* Always in quotes: bash.exe of Git would open an unquoted * by itself. */
  static string Quote(string word) {
    var b = new StringBuilder("\""); int slashes = 0;
    foreach (char c in word) {
      if (c == '\\') { slashes++; continue; }
      if (c == '"') b.Append('\\', slashes * 2 + 1); else b.Append('\\', slashes);
      b.Append(c); slashes = 0;
    }
    return b.Append('\\', slashes * 2).Append('"').ToString();
  }

  static ulong Peak(IntPtr job) { var l = new Limits(); return QueryInformationJobObject(job, LIMITS, ref l, Marshal.SizeOf(l), IntPtr.Zero) ? l.PeakJob.ToUInt64() : 0; }

  static int Main(string[] words) {
    if (words.Length < 2) { Console.Error.WriteLine("cap.exe 2G [--life=s] [--parent=id] [--cores=0,1] [--peak=file] command arguments"); return 125; }
    ulong unit = words[0].EndsWith("G") ? 1UL << 30 : 1UL << 20, max = ulong.Parse(words[0].TrimEnd('G', 'M')) * unit;
    int life = 0, parent = 0, first = 1; ulong cores = 0; string peak = null;
    for (; first < words.Length && words[first].StartsWith("--"); first++) {
      string[] o = words[first].Split(new[] { '=' }, 2);
      if (o[0] == "--life") life = int.Parse(o[1]);
      else if (o[0] == "--parent") parent = int.Parse(o[1]);
      else if (o[0] == "--cores") foreach (string n in o[1].Split(',')) cores |= 1UL << int.Parse(n);
      else if (o[0] == "--peak") peak = o[1];
    }
    IntPtr job = CreateJobObject(IntPtr.Zero, null);
    var limits = new Limits(); limits.Basic.Flags = JOB_MEMORY | KILL_ON_CLOSE | (cores > 0 ? AFFINITY : 0); limits.Basic.Affinity = new UIntPtr(cores); limits.JobMemory = new UIntPtr(max);
    if (!SetInformationJobObject(job, LIMITS, ref limits, Marshal.SizeOf(limits))) return Fail("no limit");

    var line = new StringBuilder(); for (int i = first; i < words.Length; i++) line.Append(i > first ? " " : "").Append(Quote(words[i]));
    var how = new Startup(); how.Size = Marshal.SizeOf(how); how.Flags = 0x100; how.In = GetStdHandle(-10); how.Out = GetStdHandle(-11); how.Err = GetStdHandle(-12);
    Started it;
    if (!CreateProcess(null, line, IntPtr.Zero, IntPtr.Zero, true, SUSPENDED, IntPtr.Zero, null, ref how, out it)) { Fail("cannot start " + words[first]); return 127; }
    if (!AssignProcessToJobObject(job, it.Process)) { TerminateProcess(it.Process, 125); return Fail("no job"); }
    ResumeThread(it.Thread);

    IntPtr above = parent > 0 ? OpenProcess(SYNCHRONIZE, false, parent) : IntPtr.Zero;
    if (parent > 0 && above == IntPtr.Zero) { TerminateJobObject(job, 124); return 124; }
    IntPtr[] watched = above == IntPtr.Zero ? new[] { it.Process } : new[] { it.Process, above };
    DateTime end = life > 0 ? DateTime.UtcNow.AddSeconds(life) : DateTime.MaxValue; ulong told = 0; uint code;
    for (;;) {
      uint which = WaitForMultipleObjects((uint) watched.Length, watched, false, 1000);
      ulong most = Peak(job); if (peak != null && most != told) try { File.WriteAllText(peak, (most >> 20).ToString()); told = most; } catch (IOException) { }
      if (which == 0) { GetExitCodeProcess(it.Process, out code); break; }
      if (which == 1 || DateTime.UtcNow > end) { TerminateJobObject(job, 124); return 124; }
    }
    if (code != 0 && Peak(job) > max / 100 * 95) { Console.Error.WriteLine("cap: it needed more than " + words[0] + " of memory"); return 137; }
    return unchecked((int) code);
  }
}
