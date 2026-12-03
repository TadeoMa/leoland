<#
.SYNOPSIS
  Convierte una hoja de sprites generada sobre fondo verde puro (#00FF00) en una tira .PNG
  transparente sin halo verde (despill automático), separando fotogramas mediante componentes
  conexas 2D (BFS) y alineando el pie trasero al suelo con escalado NearestNeighbor.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .\tools\slice_spritesheet.ps1 `
    -SrcPath "ruta\raw_sheet.jpg" `
    -OutStripPath ".\img\heroes\rosa_punch_strip.png" `
    -TargetCharHeight 176 `
    -CellWidth 168 `
    -CellHeight 196
#>
param(
    [Parameter(Mandatory=$true)][string]$SrcPath,
    [Parameter(Mandatory=$true)][string]$OutStripPath,
    [int]$TargetCharHeight = 176,
    [int]$CellWidth = 168,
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

public class SpriteSheetProcessor {
    public static void ProcessToUniformStrip(string srcPath, string outPath, int targetCharH, int cellW, int cellH, bool alignTorsoCenter = false) {
        using (Bitmap raw = new Bitmap(srcPath))
        using (Bitmap bmp = new Bitmap(raw.Width, raw.Height, PixelFormat.Format32bppArgb)) {
            using (Graphics g = Graphics.FromImage(bmp)) {
                g.DrawImage(raw, 0, 0, raw.Width, raw.Height);
            }

            int w = bmp.Width, h = bmp.Height;
            BitmapData bd = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb);
            byte[] buf = new byte[w * h * 4];
            Marshal.Copy(bd.Scan0, buf, 0, buf.Length);

            // Paso 1: Eliminación de croma #00FF00 + despill de borde JPEG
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

            // Paso 2: Etiquetado de componentes conexas 2D (8 vecinos)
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

            Console.WriteLine("Fotogramas detectados: " + comps.Count);
            if (comps.Count == 0) return;

            using (Bitmap strip = new Bitmap(cellW * comps.Count, cellH, PixelFormat.Format32bppArgb))
            using (Graphics gs = Graphics.FromImage(strip)) {
                gs.InterpolationMode = InterpolationMode.NearestNeighbor;
                gs.PixelOffsetMode = PixelOffsetMode.Half;
                gs.Clear(Color.Transparent);

                for (int i = 0; i < comps.Count; i++) {
                    var pts = comps[i];
                    int minX = int.MaxValue, minY = int.MaxValue, maxX = 0, maxY = 0;
                    foreach (var p in pts) {
                        if (p.X < minX) minX = p.X;
                        if (p.Y < minY) minY = p.Y;
                        if (p.X > maxX) maxX = p.X;
                        if (p.Y > maxY) maxY = p.Y;
                    }
                    int backFootX = int.MaxValue;
                    foreach (var p in pts) {
                        if (p.Y >= maxY - 18 && p.X < backFootX) backFootX = p.X;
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

                        double scale = (double)targetCharH / ch;
                        int dw = Math.Max(16, (int)Math.Round(cw * scale));
                        int dh = targetCharH;
                        int dx;
                        if (alignTorsoCenter) {
                            double sumX = 0;
                            int cntX = 0;
                            int tTop = minY + (int)(ch * 0.26);
                            int tBot = minY + (int)(ch * 0.56);
                            foreach (var p in pts) {
                                if (p.Y >= tTop && p.Y <= tBot) {
                                    sumX += (p.X - minX);
                                    cntX++;
                                }
                            }
                            double torsoRelX = cntX > 0 ? (sumX / cntX) : (cw * 0.5);
                            int scaledTorsoX = (int)Math.Round(torsoRelX * scale);
                            dx = i * cellW + (cellW / 2) - scaledTorsoX;
                        } else {
                            int anchorFootOffset = (int)Math.Round((backFootX - minX) * scale);
                            dx = i * cellW + 40 - anchorFootOffset;
                        }
                        int dy = cellH - 8 - dh;

                        gs.DrawImage(isolated, new Rectangle(dx, dy, dw, dh));
                    }
                }

                string dir = Path.GetDirectoryName(outPath);
                if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
                strip.Save(outPath, ImageFormat.Png);
                Console.WriteLine("Guardado: " + outPath + " (" + strip.Width + "x" + strip.Height + ")");
            }
        }
    }
}
"@

Add-Type -TypeDefinition $code -ReferencedAssemblies System.Drawing
[SpriteSheetProcessor]::ProcessToUniformStrip($SrcPath, $OutStripPath, $TargetCharHeight, $CellWidth, $CellHeight, $AlignTorsoCenter.IsPresent)
