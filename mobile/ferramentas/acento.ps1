# Extrai do UniDic o acento tonal das palavras do curso e salva em mobile/data/acento.json.
# Rode de novo quando entrarem palavras novas em Content/:
#   powershell -ExecutionPolicy Bypass -File mobile\ferramentas\acento.ps1 -Dic C:\pasta\sys.dic
# O sys.dic vem do unidic-mecab-2.1.2_bin.zip (46 MB), do NINJAL:
#   https://clrd.ninjal.ac.jp/unidic_archive/cwj/2.1.2/
# Com -Relatorio arquivo.txt, grava as palavras sem acento e as que tinham mais de uma entrada.
#
# UniDic: Copyright (c) 2011-2013, The UniDic Consortium, usado sob a licenca BSD
# (texto em mobile/data/LICENCA-UniDic.txt). Palavra que nao esta no UniDic fica sem acento: nada e inventado.
param([Parameter(Mandatory = $true)][string]$Dic, [string]$Relatorio = '')
$ErrorActionPreference = 'Stop'

$mobile = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$content = (Resolve-Path (Join-Path $mobile '../Content')).Path
$utf8 = New-Object Text.UTF8Encoding $false

# ---- palavras do curso: [escrita, leitura]
$words = New-Object 'System.Collections.Generic.List[string[]]'
function Add-Word([string]$jp, [string]$reading) {
  $jp = $jp.Trim()
  if ($jp -eq '') { return }
  if ($reading.Trim() -eq '') { $reading = $jp }
  $words.Add([string[]]@($jp, $reading.Trim()))
}
foreach ($f in Get-ChildItem $content -Filter 'curso_*.json') {
  $mod = [IO.File]::ReadAllText($f.FullName, $utf8) | ConvertFrom-Json
  foreach ($l in $mod.lessons) { foreach ($v in $l.vocab) { if ($v.Count -ge 3) { Add-Word $v[0] $v[1] } } }
}
foreach ($f in Get-ChildItem $content -Filter 'vocab_*.txt') {
  foreach ($line in [IO.File]::ReadAllLines($f.FullName, $utf8)) {
    $p = $line.Split('|')
    if ($line.StartsWith('#') -or $line.StartsWith('//') -or $p.Count -lt 3) { continue }
    Add-Word $p[0] $p[1]
  }
}
foreach ($f in Get-ChildItem $content -Filter 'kanji*.txt') {
  foreach ($line in [IO.File]::ReadAllLines($f.FullName, $utf8)) {
    $p = $line.Split('|')
    if ($line.StartsWith('#') -or $line.StartsWith('//') -or $p.Count -lt 5) { continue }
    foreach ($w in $p[4].Split(';')) { $x = $w.Split(':'); if ($x.Count -ge 3) { Add-Word $x[0] $x[1] } }
  }
}
# palavras do treino de melodia que nao estao no curso; com 3 campos, o acento e fixado (ou apagado, com "-")
$fixed = @{}
foreach ($line in [IO.File]::ReadAllLines((Join-Path $PSScriptRoot 'acento-extras.txt'), $utf8)) {
  $p = $line.Split('|')
  if ($line.StartsWith('//') -or $p.Count -lt 2) { continue }
  Add-Word $p[0] $p[1]
  if ($p.Count -ge 3) { $fixed[$p[0] + '|' + $p[1]] = $p[2].Trim() }
}

# ---- leitura do dicionario (formato binario do MeCab) e busca
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.IO;
using System.Text;

public class Acento {
  class Entry { public string Type; public int Cost; public string Pos; public string Lemma; }
  static Dictionary<string, List<Entry>> index = new Dictionary<string, List<Entry>>();
  const string SURU = "\u3059\u308B", MASU = "\u307E\u3059", SHIMASU = "\u3057\u307E\u3059";

  static List<string> Csv(string s) {
    var r = new List<string>(); var b = new StringBuilder(); bool q = false;
    foreach (char c in s) {
      if (c == '"') q = !q;
      else if (c == ',' && !q) { r.Add(b.ToString()); b.Clear(); }
      else b.Append(c);
    }
    r.Add(b.ToString());
    return r;
  }
  static string Kata(string s) {
    var b = new StringBuilder();
    foreach (char c in s) if (c != ' ' && c != '\u3000') b.Append(c >= '\u3041' && c <= '\u3096' ? (char)(c + 0x60) : c);
    return b.ToString();
  }
  static int Moras(string k) { int n = 0; foreach (char c in k) if ("\u30A1\u30A3\u30A5\u30A7\u30A9\u30E3\u30E5\u30E7\u30EE".IndexOf(c) < 0) n++; return n; }

  public static int Load(string path, List<string[]> words) {
    var wanted = new HashSet<string>();
    foreach (var w in words) {
      string jp = Clean(w[0]), k = Kata(Clean(w[1]));
      wanted.Add(jp + "|" + k);
      foreach (var end in new[] { SURU, SHIMASU }) if (jp.EndsWith(end) && jp.Length > end.Length && k.Length > end.Length) wanted.Add(Cut(jp, end) + "|" + Cut(k, end));
    }
    byte[] d = File.ReadAllBytes(path);
    Func<int, int> u = i => (int)BitConverter.ToUInt32(d, i);
    int dsize = u(24), tsize = u(28), fsize = u(32);
    int tok = 72 + dsize, feat = tok + tsize, n = 0;
    if (feat + fsize != d.Length) throw new Exception("sys.dic em formato inesperado");
    for (int t = tok; t < feat; t += 16) {
      int cost = BitConverter.ToInt16(d, t + 6), s = feat + u(t + 8), e = s;
      while (d[e] != 0) e++;
      var f = Csv(Encoding.UTF8.GetString(d, s, e - s));
      if (f.Count < 26) continue;
      bool basic = f[5] == "*" || f[5].StartsWith("\u7D42\u6B62\u5F62"); // forma de dicionario
      if (!basic || f[8] != f[10] || f[23] == "*" || f[23] == "") continue;
      string key = f[10] + "|" + f[18];
      if (!wanted.Contains(key)) continue;
      List<Entry> list;
      if (!index.TryGetValue(key, out list)) index[key] = list = new List<Entry>();
      // nome de pessoa ou lugar so vale se a palavra nao existir como palavra comum (yuki = neve, nao a Yuki)
      cost += f[2] == "\u4EBA\u540D" ? 200000 : f[1] == "\u56FA\u6709\u540D\u8A5E" ? 100000 : 0;
      list.Add(new Entry { Type = f[23], Cost = cost, Pos = f[0] + "-" + f[1] + "-" + f[2], Lemma = f[7] });
      n++;
    }
    return n;
  }
  static string Cut(string s, string end) { return s.Substring(0, s.Length - end.Length); }
  static string Clean(string s) { return s.Replace("\u301C", "").Replace("\uFF5E", "").Replace("~", "").Replace(" ", "").Trim(); }

  public static string Find(string jp, string reading, List<string> notes) {
    if (jp.IndexOf('\u301C') >= 0 || jp.IndexOf('\uFF5E') >= 0) return null; // sufixos e gramatica: o acento depende da palavra ligada
    string o = Clean(jp), k = Kata(Clean(reading));
    List<Entry> list;
    string how = "";
    // forma -masu: o acento cai sempre no "ma" (substantivo acentuado + shimasu conserva o do substantivo)
    if (!index.ContainsKey(o + "|" + k) && o.EndsWith(MASU) && o.Length > 2 && "\u304A\u3054\u3088".IndexOf(o[0]) < 0 && o.IndexOf('\u3092') < 0 && o.IndexOf("\u3063\u3066") < 0 && o.IndexOf("\u3054\u3056") < 0) {
      string ma = (Moras(k) - 1).ToString();
      if (!o.EndsWith(SHIMASU) || o.Length == 3 || !index.TryGetValue(Cut(o, SHIMASU) + "|" + Cut(k, SHIMASU), out list)) return ma;
      list.Sort((a, b) => a.Cost.CompareTo(b.Cost));
      string noun = list[0].Type.Split(',')[0];
      return noun == "0" ? ma : noun;
    }
    if (!index.TryGetValue(o + "|" + k, out list)) {
      // substantivo + suru: conserva o acento do substantivo
      if (!(o.EndsWith(SURU) && o.Length > 2 && index.TryGetValue(o.Substring(0, o.Length - 2) + "|" + k.Substring(0, Math.Max(0, k.Length - 2)), out list))) return null;
      how = " (suru)";
    }
    list.Sort((a, b) => a.Cost.CompareTo(b.Cost));
    var types = new HashSet<string>(); var all = new List<string>();
    foreach (var e in list) { types.Add(e.Type); all.Add(e.Type + " " + e.Lemma + " " + e.Pos + " " + e.Cost); }
    if (types.Count > 1) notes.Add(jp + "|" + reading + how + " => " + string.Join(" ; ", all));
    var ok = new List<string>();
    foreach (var a in list[0].Type.Split(',')) { int v; if (int.TryParse(a, out v) && v <= Moras(k)) ok.Add(v.ToString()); }
    return ok.Count == 0 ? null : string.Join(",", ok);
  }
}
'@

$n = [Acento]::Load((Resolve-Path $Dic).Path, $words)
$notes = New-Object 'System.Collections.Generic.List[string]'
$missing = New-Object 'System.Collections.Generic.List[string]'
$result = New-Object 'System.Collections.Generic.SortedDictionary[string,string]' ([StringComparer]::Ordinal)
$seen = New-Object 'System.Collections.Generic.HashSet[string]'
foreach ($w in $words) {
  $key = $w[0] + '|' + $w[1].Replace(' ', '')
  if (-not $seen.Add($key)) { continue }
  $a = if ($fixed.ContainsKey($key)) { $fixed[$key] } else { [Acento]::Find($w[0], $w[1], $notes) }
  if ($null -eq $a -or $a -eq '-') { $missing.Add($key) } else { $result[$key] = $a }
}

$out = Join-Path $mobile 'data/acento.json'
$lines = @($result.GetEnumerator() | ForEach-Object { '"' + $_.Key.Replace('\', '\\').Replace('"', '\"') + '":"' + $_.Value + '"' })
[IO.File]::WriteAllText($out, "{`n" + ($lines -join ",`n") + "`n}`n", $utf8)
if ($Relatorio -ne '') {
  [IO.File]::WriteAllLines($Relatorio, [string[]](@('== SEM ACENTO') + $missing + @('== MAIS DE UMA ENTRADA') + $notes), $utf8)
}
Write-Output "acento.json: $($result.Count) de $($seen.Count) palavras, $([Math]::Round((Get-Item $out).Length / 1KB)) KB ($n entradas do UniDic usadas)"
