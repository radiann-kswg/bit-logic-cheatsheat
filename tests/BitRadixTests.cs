// tests/bits.test.mjs と同じ全数照合の C# 版。C# 5 で書く（Windows PowerShell 5.1 の Add-Type でも通す）。
// 実行: powershell -NoProfile -File tests/Test-BitRadix.ps1 か、dotnet run --project tests/BitRadix.Tests.csproj

namespace RadianN.Cheatsheat
{
    using System;
    using System.Collections.Generic;
    using System.Linq;
    using System.Numerics;
    using Bits = RadianN.Cheatsheat.BitRadix;

    public static class BitRadixTests
    {
        static int checks;

        static void Equal(BigInteger actual, BigInteger expected, string what)
        {
            checks++;
            if (actual != expected) throw new Exception(what + ": " + actual + "（期待値 " + expected + "）");
        }

        static void Truth(bool ok, string what)
        {
            checks++;
            if (!ok) throw new Exception(what);
        }

        static void Throws(Action call, string what)
        {
            checks++;
            try { call(); }
            catch (ArgumentOutOfRangeException) { return; }
            throw new Exception(what + " が ArgumentOutOfRangeException にならない");
        }

        static string Binary(BigInteger x)
        {
            string s = "";
            for (int i = 7; i >= 0; i--) s += ((x >> i) & 1).IsZero ? '0' : '1';
            return s;
        }

        static BigInteger Weight(BigInteger x) { return Binary(x).Count(c => c == '1'); }

        static void CheckLamps()
        {
            for (int k = 0; k <= 6; k++)
            {
                var orders = Bits.LampOrders(k);
                var expected = Enumerable.Range(0, 64).Select(x => new BigInteger(x)).Where(x => Weight(x) == k).ToArray();
                Truth(orders[0].SequenceEqual(expected), "lamp numeric");
                Truth(orders[1].SequenceEqual(expected.OrderBy(Bits.Ungray)), "lamp reflected");
                if (k == 0 || k == 6)
                {
                    Equal(orders[1].Length, 1, "singleton");
                    continue;
                }
                var path = orders[1];
                for (int i = 0; i < path.Length; i++)
                    Equal(Weight(path[i] ^ path[(i + 1) % path.Length]), 2, "exchange");
            }
            var lamps = Bits.LampOrders(3);
            var flips = lamps[0].Skip(1).Select((x, i) => Weight(x ^ lamps[0][i])).ToArray();
            Equal(flips.Count(d => d == 2), 14, "two flips");
            Equal(flips.Count(d => d == 4), 4, "four flips");
            Equal(flips.Count(d => d == 6), 1, "six flips");
            Equal(lamps[1].Length, 20, "lamp count");
            Equal(lamps[1].Last(), 35, "return from");
            Equal(lamps[1].First(), 7, "return to");
            Throws(() => Bits.LampOrders(-1), "negative weight");
            Throws(() => Bits.LampOrders(7), "too many lamps");
        }

        static void CheckRectangle(SplitResult[] points, BigInteger x0, BigInteger y0, BigInteger x1, BigInteger y1)
        {
            var hits = points.Select(p => x0 <= p.X && p.X <= x1 && y0 <= p.Y && p.Y <= y1).ToArray();
            var ranges = Bits.MortonRanges(x0, y0, x1, y1);
            int count = 0;
            for (int z = 0; z < hits.Length; z++)
            {
                if (!hits[z]) continue;
                int first = z;
                while (z + 1 < hits.Length && hits[z + 1]) z++;
                Truth(ranges[count++].SequenceEqual(new BigInteger[] { first, z }), "Morton range");
            }
            Equal(ranges.Length, count, "Morton range count");
        }

        // 端・2 の累乗・7 の倍数の前後と、固定シードの乱数 4096 件。tests/bits.test.mjs の samples と同じ列
        static IEnumerable<BigInteger> Samples(int width)
        {
            BigInteger limit = BigInteger.One << width;
            for (BigInteger x = 1; x <= limit; x *= 2)
                foreach (BigInteger pivot in new[] { x, x - x % 7 })
                    foreach (BigInteger n in new[] { pivot - 1, pivot, pivot + 1 })
                        if (n >= 0 && n < limit) yield return n;
            BigInteger state = 52;
            for (int i = 0; i < 4096; i++)
            {
                state = (state * BigInteger.Parse("6364136223846793005") + BigInteger.Parse("1442695040888963407")) % limit;
                yield return state;
            }
        }

        /// <summary>全テストを実行し、結果の 1 行を返す。失敗すると例外を投げる。</summary>
        public static string Run()
        {
            checks = 0;
            DateTime start = DateTime.Now;
            // 01–02
            string[] boundary = { "00│110100", "01│000001", "01│001110", "01│011011" };
            for (BigInteger n = 0; n < 16; n++)
            {
                Equal(Bits.Div5(n), n / 5, "Div5(" + n + ")");
                BigInteger p = n * 13, second = (p & 63) * 5;
                Truth(p < 256 && second < 512, "product widths");
                Equal(second >> 6, n % 5, "direct " + n);
                if (n >= 4 && n <= 7) Truth(Binary(p).Insert(2, "│") == boundary[(int)n - 4], "boundary " + n);
                if (n == 7) Equal(second, 135, "10│000111");
                if (n == 14) Equal(second, 270, "9 bits");
            }
            for (BigInteger n = 0; n < 256; n++) Equal(Bits.Div7(n), n / 7, "Div7(" + n + ")");
            // 03
            for (BigInteger n = 0; n < 65536; n++) Equal(Bits.Mod7(n), n % 7, "Mod7(" + n + ")");
            foreach (BigInteger n in Samples(32)) Equal(Bits.Mod7(n), n % 7, "Mod7(" + n + ")");
            // 04–05
            for (BigInteger a = 0; a < 256; a++)
            {
                Equal(Bits.Times5(a), a * 5, "Times5(" + a + ")");
                for (BigInteger b = 0; b < 256; b++)
                {
                    PixelsResult p = Bits.Pixels(a, b);
                    Equal(p.Saturated, a + b < 256 ? a + b : 255, "Pixels 飽和");
                    Equal(p.Average, (a + b + 1) / 2, "Pixels 平均");
                }
            }
            // 06–09, 15
            for (BigInteger x = 0; x < 256; x++)
            {
                string s = Binary(x);
                List<int> positions = new List<int>();
                for (int i = 0; i < 8; i++) if (s[7 - i] == '1') positions.Add(i);
                BigInteger first = positions.Count > 0 ? BigInteger.One << positions[0] : 0;
                Equal(Bits.Lowest(x).Bit, first, "Lowest(" + x + ").bit");
                Equal(Bits.Lowest(x).Rest, x - first, "Lowest(" + x + ").rest");
                Equal(Bits.Zeros(x).Clz, s.Length - s.TrimStart('0').Length, "Zeros(" + x + ").clz");
                Equal(Bits.Zeros(x).Ctz, s.Length - s.TrimEnd('0').Length, "Zeros(" + x + ").ctz");
                Equal(Bits.Pop(x), Weight(x), "Pop(" + x + ")");
                BigInteger next = x + 1;
                while (next < 256 && Weight(next) != Weight(x)) next++;
                BigInteger? got = Bits.Next(x);
                Truth(next == 256 ? !got.HasValue : got == next, "Next(" + x + ")");
                for (int i = 0; i <= 8; i++)
                {
                    Equal(Bits.Rank(x, i), positions.Count(q => q < i), "Rank(" + x + ", " + i + ")");
                    Equal(Bits.Select(x, i), i < positions.Count ? positions[i] : -1, "Select(" + x + ", " + i + ")");
                }
            }
            // 10
            for (BigInteger word = 0; word < 65536; word++)
            {
                BigInteger low = word % 256, high = word / 256;
                for (BigInteger c = 0; c < 256; c++)
                    Truth(Bits.HasByte(word, c) == (c == low || c == high), "HasByte(" + word + ", " + c + ")");
            }
            // 11–13
            CheckLamps();
            List<string> codes = new List<string> { "" };
            for (int i = 0; i < 8; i++)
            {
                List<string> reflected = codes.Select(c => "0" + c).ToList();
                reflected.AddRange(Enumerable.Reverse(codes).Select(c => "1" + c));
                codes = reflected;
            }
            for (BigInteger x = 0; x < 256; x++)
            {
                Truth(Binary(Bits.Gray(x)) == codes[(int)x], "Gray(" + x + ")");
                Equal(Bits.Ungray(Bits.Gray(x)), x, "Ungray(Gray(" + x + "))");
                Equal(Weight(Bits.Gray(x) ^ Bits.Gray((x + 1) % 256)), 1, "Gray の隣 " + x);
                Truth(Binary(Bits.Reverse(x)) == new string(Binary(x).Reverse().ToArray()), "Reverse(" + x + ")");
            }
            for (BigInteger x = 0; x < 16; x++)
                for (BigInteger y = 0; y < 16; y++)
                {
                    BigInteger z = Bits.Morton(x, y);
                    string s = "";
                    for (int i = 4; i < 8; i++) s += Binary(y)[i].ToString() + Binary(x)[i];
                    Truth(Binary(z) == s, "Morton(" + x + ", " + y + ")");
                    Equal(Bits.Split(z).X, x, "Split x");
                    Equal(Bits.Split(z).Y, y, "Split y");
                }
            // 12　図9は最下位が y なので、座標を交換する。
            Truth(Bits.Split(58).X == 4 && Bits.Split(58).Y == 7, "Fig. 9 record");
            Truth(Bits.MortonRanges(5, 3, 10, 5).SelectMany(pair => pair).SequenceEqual(
                new BigInteger[] { 27, 27, 30, 31, 49, 49, 51, 55, 74, 75, 78, 78, 96, 100, 102, 102 }), "Fig. 9 ranges");
            var points = Enumerable.Range(0, 256).Select(z => Bits.Split(z)).ToArray();
            var ends = Enumerable.Range(0, 16);
            foreach (BigInteger x0 in ends) foreach (BigInteger x1 in ends) if (x0 <= x1)
                foreach (BigInteger y0 in ends) foreach (BigInteger y1 in ends) if (y0 <= y1)
                    CheckRectangle(points, x0, y0, x1, y1);
            // 14
            for (BigInteger mask = 0; mask < 256; mask++)
                for (BigInteger x = 0; x < 256; x++)
                {
                    string m = Binary(mask), bx = Binary(x), picked = "0";
                    for (int i = 0; i < 8; i++) if (m[i] == '1') picked += bx[i];
                    BigInteger expected = picked.Aggregate(BigInteger.Zero, (acc, ch) => acc * 2 + (ch - '0'));
                    BigInteger g = Bits.Gather(x, mask);
                    Equal(g, expected, "Gather(" + x + ", " + mask + ")");
                    Equal(Bits.Scatter(g, mask), x & mask, "Scatter(Gather)");
                    Equal(Bits.Gather(Bits.Scatter(x, mask), mask), x % (BigInteger.One << (int)Weight(mask)), "Gather(Scatter)");
                }
            // 16
            foreach (BigInteger board in Samples(64))
            {
                BigInteger expected = 0;
                for (int i = 0; i < 64; i++)
                    if (i % 8 < 7 && !((board >> i) & 1).IsZero) expected += BigInteger.One << (i + 1);
                Equal(Bits.East(board), expected, "East(" + board + ")");
            }
            // 17–18
            for (BigInteger a = 0; a < 256; a++)
                for (BigInteger b = 0; b < 256; b++)
                {
                    foreach (BigInteger c in new BigInteger[] { 0, 1 }) Equal(Bits.Add(a, b, c), a + b + c, "Add(" + a + ", " + b + ", " + c + ")");
                    bool[] parity = new bool[15];
                    for (int i = 0; i < 8; i++)
                        for (int j = 0; j < 8; j++)
                            if (Binary(a)[7 - i] == '1' && Binary(b)[7 - j] == '1') parity[i + j] = !parity[i + j];
                    BigInteger product = 0;
                    for (int i = 14; i >= 0; i--) product = product * 2 + (parity[i] ? 1 : 0);
                    Equal(Bits.Clmul(a, b), product, "Clmul(" + a + ", " + b + ")");
                }
            for (BigInteger a = 0; a < 256; a++)
            {
                BigInteger state = 0;
                foreach (char digit in Binary(a))
                {
                    bool feedback = ((state >> 2) ^ (digit - '0')) != 0;
                    state = (state * 2 % 8) ^ (feedback ? 3 : 0);
                }
                Equal(Bits.Crc3(a), state, "Crc3(" + a + ")");
            }
            // 入力検査: 幅の外と負
            Throws(() => Bits.Div5(16), "Div5(16)"); Throws(() => Bits.Div5(-1), "Div5(-1)");
            Throws(() => Bits.Div7(256), "Div7(256)"); Throws(() => Bits.Mod7(BigInteger.One << 32), "Mod7(2^32)");
            Throws(() => Bits.Times5(256), "Times5(256)"); Throws(() => Bits.Pixels(256, 0), "Pixels(256, 0)"); Throws(() => Bits.Pixels(0, 256), "Pixels(0, 256)");
            Throws(() => Bits.Lowest(256), "Lowest(256)"); Throws(() => Bits.Pop(256), "Pop(256)"); Throws(() => Bits.Zeros(-1), "Zeros(-1)");
            Throws(() => Bits.Next(256), "Next(256)"); Throws(() => Bits.HasByte(65536, 0), "HasByte(65536, 0)"); Throws(() => Bits.HasByte(0, 256), "HasByte(0, 256)");
            Throws(() => Bits.Gray(256), "Gray(256)"); Throws(() => Bits.Ungray(256), "Ungray(256)"); Throws(() => Bits.Reverse(256), "Reverse(256)");
            Throws(() => Bits.Gather(256, 1), "Gather(256, 1)"); Throws(() => Bits.Gather(1, 256), "Gather(1, 256)");
            Throws(() => Bits.Scatter(256, 1), "Scatter(256, 1)"); Throws(() => Bits.Scatter(1, 256), "Scatter(1, 256)");
            Throws(() => Bits.Morton(16, 0), "Morton(16, 0)"); Throws(() => Bits.Morton(0, 16), "Morton(0, 16)"); Throws(() => Bits.Split(256), "Split(256)");
            Throws(() => Bits.MortonRanges(-1, 0, 0, 0), "negative");
            Throws(() => Bits.MortonRanges(0, 0, 16, 0), "x width");
            Throws(() => Bits.MortonRanges(0, 0, 0, 16), "y width");
            Throws(() => Bits.MortonRanges(1, 0, 0, 0), "x reversed");
            Throws(() => Bits.MortonRanges(0, 1, 0, 0), "y reversed");
            Throws(() => Bits.Rank(256, 0), "Rank(256, 0)"); Throws(() => Bits.Rank(0, 9), "Rank(0, 9)"); Throws(() => Bits.Rank(0, -1), "Rank(0, -1)");
            Throws(() => Bits.Select(256, 0), "Select(256, 0)"); Throws(() => Bits.Select(0, -1), "Select(0, -1)");
            Throws(() => Bits.East(BigInteger.One << 64), "East(2^64)"); Throws(() => Bits.East(-1), "East(-1)");
            Throws(() => Bits.Add(256, 0, 0), "Add(256, 0, 0)"); Throws(() => Bits.Add(0, 256, 0), "Add(0, 256, 0)"); Throws(() => Bits.Add(0, 0, 2), "Add(0, 0, 2)");
            Throws(() => Bits.Clmul(256, 1), "Clmul(256, 1)"); Throws(() => Bits.Clmul(1, 256), "Clmul(1, 256)"); Throws(() => Bits.Crc3(256), "Crc3(256)");
            return string.Format("Passed all bit radix tests ({0} checks, {1:0.0} s).", checks, (DateTime.Now - start).TotalSeconds);
        }

        public static int Main()
        {
            try
            {
                Console.WriteLine(Run());
                return 0;
            }
            catch (Exception e)
            {
                Console.Error.WriteLine(e.Message);
                return 1;
            }
        }
    }
}
