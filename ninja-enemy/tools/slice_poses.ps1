<#
.SYNOPSIS
  Extrae poses individuales (p. ej. run, kick, katana) de una hoja sobre fondo verde #00FF00
  mediante componentes conexas 2D (BFS) y las guarda como archivos .PNG individuales escalados.
#>
param(
    [Parameter(Mandatory=$true)][string]$SrcPath,
    [Parameter(Mandatory=$true)][string]$OutDir,
    [Parameter(Mandatory=$true)][string[]]$Names,
    [Parameter(Mandatory=$true)][int[]]$Heights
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

public class SinglePoseSlicer {
    public static void SlicePoses(string srcPath, string outDir, string[] names, int[] heights) {
        using (Bitmap raw = new Bitmap(srcPath))
        using (Bitmap bmp = new Bitmap(raw.Width, raw.Height, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(bmp)) {
                g.DrawImage(raw, 0, 0, raw.Width, raw.Height);
            }

            int w = bmp.Width, h = bmp.Height;
            BitmapData bd = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            byte[] buf = new byte[w * h * 4];
            Marshal.Copy(bd.Scan0, buf, 0, buf.Length);

            for (int i = 0; i < buf.Length; i += 4) {
                int b = buf[i], gr = buf[i + 1], r = buf[i + 2];
                int maxRB = r > b ? r : b;
                if (gr > 115 && (gr - maxRB) > 40) {
                    buf[i] = 0; buf[i + 1] = 0; buf[i + 2] = 0; buf[i + 3] = 0;
                } else if (gr - maxRB > 14) {
                    if (r < 95 && b < 95) {
                        buf[i] = 18; buf[i + 1] = 10; buf[i + 2] = 14; buf[i + 3] = 255;
                    } else {
                        buf[i + 1] = (byte)maxRB;
                        buf[i + 3] = 255;
                    }
                } else {
                    buf[i + 3] = 255;
                }
            }

            int[] labels = new int[w * h];
            var comps = new List<List<Point>>();
            int nextLabel = 1;
            var q = new Queue<Point>();

            for (int y = 0; y < h; y++) {
                for (int x = 0; x < w; x++) {
                    int pIdx = y * w + x;
                    if (buf[pIdx * 4 + 3] > 0 && labels[pIdx] == 0) {
                        var pts = new List<Point>();
                        labels[pIdx] = nextLabel;
                        q.Enqueue(new Point(x, y));
                        while (q.Count > 0) {
                            Point cur = q.Dequeue();
                            pts.Add(cur);
                            for (int dy = -1; dy <= 1; dy++) {
                                for (int dx = -1; dx <= 1; dx++) {
                                    if (dx == 0 && dy == 0) continue;
                                    int nx = cur.X + dx, ny = cur.Y + dy;
                                    if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                        int nIdx = ny * w + nx;
                                        if (buf[nIdx * 4 + 3] > 0 && labels[nIdx] == 0) {
                                            labels[nIdx] = nextLabel;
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
            bmp.UnlockBits(bd);

            comps.Sort((a, b) => {
                int ax = int.MaxValue, bx = int.MaxValue;
                foreach (var p in a) if (p.X < ax) ax = p.X;
                foreach (var p in b) if (p.X < bx) bx = p.X;
                return ax.CompareTo(bx);
            });

            Console.WriteLine("Poses detectadas: " + comps.Count);
            Directory.CreateDirectory(outDir);

            int count = Math.Min(comps.Count, names.Length);
            for (int i = 0; i < count; i++) {
                var pts = comps[i];
                int minX = int.MaxValue, minY = int.MaxValue, maxX = 0, maxY = 0;
                foreach (var p in pts) {
                    if (p.X < minX) minX = p.X;
                    if (p.Y < minY) minY = p.Y;
                    if (p.X > maxX) maxX = p.X;
                    if (p.Y > maxY) maxY = p.Y;
                }
                int cw = maxX - minX + 1, ch = maxY - minY + 1;
                using (Bitmap isolated = new Bitmap(cw, ch, PixelFormat.Format32bppArgb)) {
                    BitmapData ibd = isolated.LockBits(new Rectangle(0, 0, cw, ch), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
                    byte[] ibuf = new byte[cw * ch * 4];
                    foreach (var p in pts) {
                        int sIdx = (p.Y * w + p.X) * 4;
                        int dIdx = ((p.Y - minY) * cw + (p.X - minX)) * 4;
                        ibuf[dIdx] = buf[sIdx]; ibuf[dIdx + 1] = buf[sIdx + 1]; ibuf[dIdx + 2] = buf[sIdx + 2]; ibuf[dIdx + 3] = 255;
                    }
                    Marshal.Copy(ibuf, 0, ibd.Scan0, ibuf.Length);
                    isolated.UnlockBits(ibd);

                    int targetH = heights[Math.Min(i, heights.Length - 1)];
                    double sc = (double)targetH / ch;
                    int dw = Math.Max(16, (int)Math.Round(cw * sc));
                    using (Bitmap dst = new Bitmap(dw, targetH, PixelFormat.Format32bppArgb))
                    using (Graphics gd = Graphics.FromImage(dst)) {
                        gd.InterpolationMode = InterpolationMode.NearestNeighbor;
                        gd.PixelOffsetMode = PixelOffsetMode.Half;
                        gd.Clear(Color.Transparent);
                        gd.DrawImage(isolated, new Rectangle(0, 0, dw, targetH));
                        string outPath = Path.Combine(outDir, names[i] + ".png");
                        dst.Save(outPath, ImageFormat.Png);
                        Console.WriteLine("  Guardado: " + outPath + " (" + dw + "x" + targetH + ")");
                    }
                }
            }
        }
    }
}
"@

Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing
[SinglePoseSlicer]::SlicePoses($SrcPath, $OutDir, $Names, $Heights)
