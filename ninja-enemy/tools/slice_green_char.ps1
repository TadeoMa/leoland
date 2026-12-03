<#
.SYNOPSIS
  Recorta personajes de piel VERDE (como Ninja Dino) sobre fondo croma #00FF00 usando
  inundación desde el exterior (Flood-Fill de fondo puro #00FF00) para conservar intactas
  todas las escamas verdes del personaje dentro de su contorno oscuro.
#>
param(
    [Parameter(Mandatory=$true)][string]$SrcPath,
    [Parameter(Mandatory=$true)][string]$Mode, # 'strip' o 'poses'
    [string]$OutStripPath = "",
    [string]$OutDir = "",
    [string[]]$Names = @(),
    [int[]]$Heights = @(),
    [int]$TargetCharHeight = 172,
    [int]$CellWidth = 216,
    [int]$CellHeight = 196,
    [switch]$AlignTorsoCenter
)

Add-Type -AssemblyName System.Drawing

$code = @"
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public class GreenCharSlicer {
    static bool IsPureChromaBg(int r, int g, int b) {
        // #00FF00 background (with JPEG tolerance) vs emerald dino skin (#2FB344 has G~179, R~47, B~68)
        return g >= 210 && r <= 95 && b <= 95 && (g - Math.Max(r, b)) >= 125;
    }

    public static void RemoveChromaPreserveSubject(Bitmap bmp, out byte[] buf) {
        int w = bmp.Width, h = bmp.Height;
        BitmapData bd = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
        buf = new byte[w * h * 4];
        Marshal.Copy(bd.Scan0, buf, 0, buf.Length);

        // Mark all pure #00FF00 chroma pixels (including interior holes between legs/arms/tail!)
        bool[] bg = new bool[w * h];
        for (int p = 0; p < w * h; p++) {
            int i = p * 4;
            int b = buf[i], g = buf[i + 1], r = buf[i + 2];
            if (IsPureChromaBg(r, g, b)) {
                bg[p] = true;
                buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
            } else {
                buf[i + 3] = 255;
            }
        }

        // Clean 1px JPEG green halo ONLY on dark outline pixels directly touching removed bg
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x;
                if (bg[p]) continue;
                bool touchesBg = false;
                for (int dy = -1; dy <= 1 && !touchesBg; dy++) {
                    for (int dx = -1; dx <= 1; dx++) {
                        int nx = x + dx, ny = y + dy;
                        if (nx < 0 || nx >= w || ny < 0 || ny >= h || bg[ny * w + nx]) {
                            touchesBg = true;
                            break;
                        }
                    }
                }
                if (touchesBg) {
                    int i = p * 4;
                    int b = buf[i], g = buf[i + 1], r = buf[i + 2];
                    int maxRB = Math.Max(r, b);
                    if (g > 165 && (g - maxRB) > 95) {
                        buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
                    } else if ((g - maxRB) > 25 && maxRB < 90) {
                        buf[i] = 20; buf[i + 1] = 22; buf[i + 2] = 20; buf[i + 3] = 255;
                    }
                }
            }
        }
        Marshal.Copy(buf, 0, bd.Scan0, buf.Length);
        bmp.UnlockBits(bd);
    }

    static List<List<Point>> FindComponents(byte[] buf, int w, int h) {
        int[] labels = new int[w * h];
        var comps = new List<List<Point>>();
        int nextLabel = 1;
        var q = new Queue<Point>();
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int p = y * w + x;
                if (buf[p * 4 + 3] > 0 && labels[p] == 0) {
                    var pts = new List<Point>();
                    labels[p] = nextLabel;
                    q.Enqueue(new Point(x, y));
                    while (q.Count > 0) {
                        Point cur = q.Dequeue();
                        pts.Add(cur);
                        for (int dy = -1; dy <= 1; dy++) {
                            for (int dx = -1; dx <= 1; dx++) {
                                if (dx == 0 && dy == 0) continue;
                                int nx = cur.X + dx, ny = cur.Y + dy;
                                if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                                    int np = ny * w + nx;
                                    if (buf[np * 4 + 3] > 0 && labels[np] == 0) {
                                        labels[np] = nextLabel;
                                        q.Enqueue(new Point(nx, ny));
                                    }
                                }
                            }
                        }
                    }
                    if (pts.Count > 900) comps.Add(pts);
                    nextLabel++;
                }
            }
        }
        comps.Sort((a, b) => {
            int ax = int.MaxValue, bx = int.MaxValue;
            foreach (var pt in a) if (pt.X < ax) ax = pt.X;
            foreach (var pt in b) if (pt.X < bx) bx = pt.X;
            return ax.CompareTo(bx);
        });
        return comps;
    }

    public static void ProcessStrip(string srcPath, string outPath, int targetCharH, int cellW, int cellH, bool alignCenter) {
        using (Bitmap raw = new Bitmap(srcPath))
        using (Bitmap bmp = new Bitmap(raw.Width, raw.Height, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(bmp)) g.DrawImage(raw, 0, 0, raw.Width, raw.Height);
            byte[] buf;
            RemoveChromaPreserveSubject(bmp, out buf);
            var comps = FindComponents(buf, bmp.Width, bmp.Height);
            Console.WriteLine("Fotogramas detectados: " + comps.Count);
            if (comps.Count < 4) throw new Exception("Se esperaban 4 fotogramas, encontrados: " + comps.Count);

            int refMaxH = 0;
            var boxes = new Rectangle[4];
            var centers = new double[4];
            for (int i = 0; i < 4; i++) {
                int minX = int.MaxValue, minY = int.MaxValue, maxX = 0, maxY = 0;
                foreach (var p in comps[i]) {
                    if (p.X < minX) minX = p.X; if (p.Y < minY) minY = p.Y;
                    if (p.X > maxX) maxX = p.X; if (p.Y > maxY) maxY = p.Y;
                }
                int bh = maxY - minY + 1;
                boxes[i] = new Rectangle(minX, minY, maxX - minX + 1, bh);
                if (bh > refMaxH) refMaxH = bh;

                int bandTop = minY + (int)(bh * 0.25);
                int bandBot = minY + (int)(bh * 0.62);
                long sumX = 0; int cnt = 0;
                foreach (var p in comps[i]) {
                    if (p.Y >= bandTop && p.Y <= bandBot) { sumX += (p.X - minX); cnt++; }
                }
                centers[i] = cnt > 0 ? (double)sumX / cnt : (maxX - minX + 1) * 0.45;
            }

            double scale = (double)targetCharH / refMaxH;
            Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(outPath)));
            using (Bitmap outStrip = new Bitmap(cellW * 4, cellH, PixelFormat.Format32bppArgb))
            using (Graphics gs = Graphics.FromImage(outStrip)) {
                gs.Clear(Color.Transparent);
                gs.InterpolationMode = InterpolationMode.NearestNeighbor;
                gs.PixelOffsetMode = PixelOffsetMode.Half;
                for (int i = 0; i < 4; i++) {
                    Rectangle r = boxes[i];
                    using (Bitmap iso = new Bitmap(r.Width, r.Height, PixelFormat.Format32bppArgb)) {
                        BitmapData ibd = iso.LockBits(new Rectangle(0, 0, r.Width, r.Height), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
                        byte[] ibuf = new byte[r.Width * r.Height * 4];
                        foreach (var p in comps[i]) {
                            int sIdx = (p.Y * bmp.Width + p.X) * 4;
                            int dIdx = ((p.Y - r.Y) * r.Width + (p.X - r.X)) * 4;
                            ibuf[dIdx] = buf[sIdx]; ibuf[dIdx+1] = buf[sIdx+1]; ibuf[dIdx+2] = buf[sIdx+2]; ibuf[dIdx+3] = 255;
                        }
                        Marshal.Copy(ibuf, 0, ibd.Scan0, ibuf.Length);
                        iso.UnlockBits(ibd);

                        int dw = Math.Max(1, (int)Math.Round(r.Width * scale));
                        int dh = Math.Max(1, (int)Math.Round(r.Height * scale));
                        int targetCenterInCell = alignCenter ? (cellW / 2) : (int)Math.Round(cellW * 0.44);
                        int dx = i * cellW + (targetCenterInCell - (int)Math.Round(centers[i] * scale));
                        dx = Math.Max(i * cellW + 2, Math.Min((i + 1) * cellW - dw - 2, dx));
                        int dy = cellH - 6 - dh;
                        gs.DrawImage(iso, new Rectangle(dx, dy, dw, dh), new Rectangle(0, 0, r.Width, r.Height), GraphicsUnit.Pixel);
                    }
                }
                outStrip.Save(outPath, ImageFormat.Png);
            }
            Console.WriteLine("Guardado strip: " + outPath + " (" + (cellW * 4) + "x" + cellH + ")");
        }
    }

    public static void ProcessPoses(string srcPath, string outDir, string[] names, int[] heights) {
        using (Bitmap raw = new Bitmap(srcPath))
        using (Bitmap bmp = new Bitmap(raw.Width, raw.Height, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(bmp)) g.DrawImage(raw, 0, 0, raw.Width, raw.Height);
            byte[] buf;
            RemoveChromaPreserveSubject(bmp, out buf);
            var comps = FindComponents(buf, bmp.Width, bmp.Height);
            Console.WriteLine("Poses detectadas: " + comps.Count);
            Directory.CreateDirectory(outDir);
            int count = Math.Min(comps.Count, names.Length);
            for (int i = 0; i < count; i++) {
                int minX = int.MaxValue, minY = int.MaxValue, maxX = 0, maxY = 0;
                foreach (var p in comps[i]) {
                    if (p.X < minX) minX = p.X; if (p.Y < minY) minY = p.Y;
                    if (p.X > maxX) maxX = p.X; if (p.Y > maxY) maxY = p.Y;
                }
                int cw = maxX - minX + 1, ch = maxY - minY + 1;
                using (Bitmap iso = new Bitmap(cw, ch, PixelFormat.Format32bppArgb)) {
                    BitmapData ibd = iso.LockBits(new Rectangle(0, 0, cw, ch), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
                    byte[] ibuf = new byte[cw * ch * 4];
                    foreach (var p in comps[i]) {
                        int sIdx = (p.Y * bmp.Width + p.X) * 4;
                        int dIdx = ((p.Y - minY) * cw + (p.X - minX)) * 4;
                        ibuf[dIdx] = buf[sIdx]; ibuf[dIdx+1] = buf[sIdx+1]; ibuf[dIdx+2] = buf[sIdx+2]; ibuf[dIdx+3] = 255;
                    }
                    Marshal.Copy(ibuf, 0, ibd.Scan0, ibuf.Length);
                    iso.UnlockBits(ibd);

                    int th = heights[Math.Min(i, heights.Length - 1)];
                    int tw = Math.Max(1, (int)Math.Round(cw * ((double)th / ch)));
                    using (Bitmap scaled = new Bitmap(tw, th, PixelFormat.Format32bppArgb))
                    using (Graphics gs = Graphics.FromImage(scaled)) {
                        gs.InterpolationMode = InterpolationMode.NearestNeighbor;
                        gs.PixelOffsetMode = PixelOffsetMode.Half;
                        gs.DrawImage(iso, new Rectangle(0, 0, tw, th), new Rectangle(0, 0, cw, ch), GraphicsUnit.Pixel);
                        string outFile = Path.Combine(outDir, names[i] + ".png");
                        scaled.Save(outFile, ImageFormat.Png);
                        Console.WriteLine("Guardado: " + outFile + " (" + tw + "x" + th + ")");
                    }
                }
            }
        }
    }
}
"@

Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing
if ($Mode -eq 'strip') {
    [GreenCharSlicer]::ProcessStrip($SrcPath, $OutStripPath, $TargetCharHeight, $CellWidth, $CellHeight, $AlignTorsoCenter.IsPresent)
} else {
    [GreenCharSlicer]::ProcessPoses($SrcPath, $OutDir, $Names, $Heights)
}
