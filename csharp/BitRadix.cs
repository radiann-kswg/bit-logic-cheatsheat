// 二値の応用例。examples/bits.mjs と同じ計算の C# 版で、パッケージには入れない見本。関数は JS と 1 対 1 で、名前の先頭を大文字にした。
// Unity・.NET Standard 2.0・Windows PowerShell 5.1 の Add-Type（C# 5）のどれでも通る書き方に限る。
// 特記しない入力は符号なし 8 ビット。幅の外は ArgumentOutOfRangeException。定数の導出と境界は docs/cases/ を参照。
namespace RadianN.Cheatsheat
{
    using System;
    using System.Collections.Generic;
    using System.Numerics;

    /// <summary>Pixels の結果。上限で止めた和と、中点を上に丸めた平均。</summary>
    public sealed class PixelsResult
    {
        public BigInteger Saturated { get; private set; }
        public BigInteger Average { get; private set; }
        internal PixelsResult(BigInteger saturated, BigInteger average) { Saturated = saturated; Average = average; }
    }

    /// <summary>Lowest の結果。最下位の 1 と、それを消した残り。</summary>
    public sealed class LowestResult
    {
        public BigInteger Bit { get; private set; }
        public BigInteger Rest { get; private set; }
        internal LowestResult(BigInteger bit, BigInteger rest) { Bit = bit; Rest = rest; }
    }

    /// <summary>Zeros の結果。先頭と末尾の連続する 0 の数。</summary>
    public sealed class ZerosResult
    {
        public BigInteger Clz { get; private set; }
        public BigInteger Ctz { get; private set; }
        internal ZerosResult(BigInteger clz, BigInteger ctz) { Clz = clz; Ctz = ctz; }
    }

    /// <summary>Split の結果。Morton のキーから戻した座標。</summary>
    public sealed class SplitResult
    {
        public BigInteger X { get; private set; }
        public BigInteger Y { get; private set; }
        internal SplitResult(BigInteger x, BigInteger y) { X = x; Y = y; }
    }

    public static class BitRadix
    {
        static BigInteger Unsigned(BigInteger n, string name, int width = 8)
        {
            if (n.Sign < 0 || (n >> width) != 0) throw new ArgumentOutOfRangeException(name, "unsigned width");
            return n;
        }

        public static BigInteger Div5(BigInteger n)
        {
            return (Unsigned(n, "n", 4) * 13) >> 6;
        }

        public static BigInteger Div7(BigInteger n)
        {
            BigInteger h = (Unsigned(n, "n") * 37) >> 8;
            return (h + ((n - h) >> 1)) >> 2;
        }

        // 32 ビット n の % 7。下位 64 ビットを残してから 7 を掛ける。
        static readonly BigInteger Reciprocal7 = ((BigInteger.One << 64) + 6) / 7;
        static readonly BigInteger Mask64 = (BigInteger.One << 64) - 1;
        public static BigInteger Mod7(BigInteger n)
        {
            BigInteger low = (Unsigned(n, "n", 32) * Reciprocal7) & Mask64;
            return (low * 7) >> 64;
        }

        public static BigInteger Times5(BigInteger n)
        {
            return (Unsigned(n, "n") << 2) + n;
        }

        public static PixelsResult Pixels(BigInteger a, BigInteger b)
        {
            BigInteger sum = Unsigned(a, "a") + Unsigned(b, "b");
            return new PixelsResult(sum > 255 ? new BigInteger(255) : sum, (a | b) - ((a ^ b) >> 1));
        }

        static BigInteger Isolate(BigInteger x) { return x & -x; }
        static BigInteger Clear(BigInteger x) { return x & (x - 1); }

        public static LowestResult Lowest(BigInteger x)
        {
            Unsigned(x, "x");
            return new LowestResult(Isolate(x), Clear(x));
        }

        public static BigInteger Pop(BigInteger x)
        {
            Unsigned(x, "x");
            BigInteger pairs = x - ((x >> 1) & 0x55);
            BigInteger halves = (pairs & 0x33) + ((pairs >> 2) & 0x33);
            return (halves + (halves >> 4)) & 15;
        }

        public static ZerosResult Zeros(BigInteger x)
        {
            Unsigned(x, "x");
            BigInteger fill = x;
            foreach (int step in new[] { 1, 2, 4 }) fill |= fill >> step;
            return new ZerosResult(8 - Pop(fill), Pop((Isolate(x) - 1) & 255));
        }

        // 次が無ければ null。
        public static BigInteger? Next(BigInteger x)
        {
            if (Unsigned(x, "x").IsZero) return null;
            BigInteger c = Isolate(x), r = x + c;
            if (r > 255) return null;
            return r | (((r ^ x) >> 2) / c);
        }

        // 2 バイトのどちらかが指定値か。位置マスクには使わない。
        public static bool HasByte(BigInteger word, BigInteger target)
        {
            BigInteger z = Unsigned(word, "word", 16) ^ (Unsigned(target, "target") * 0x0101);
            return ((z - 0x0101) & ~z & 0x8080) != 0;
        }

        // 6 灯のデモ。数値順と反射順の 2 列を、先頭を再掲せずに返す。
        internal static BigInteger[][] LampOrders(BigInteger weight)
        {
            if (weight < 0 || weight > 6) throw new ArgumentOutOfRangeException("weight");
            var numeric = new List<BigInteger>();
            var reflected = new List<BigInteger>();
            for (BigInteger? x = (BigInteger.One << (int)weight) - 1; x.HasValue && x.Value < 64; x = Next(x.Value))
                numeric.Add(x.Value);
            for (BigInteger i = 0; i < 64; i++)
            {
                var word = Gray(i);
                if (Pop(word) == weight) reflected.Add(word);
            }
            return new[] { numeric.ToArray(), reflected.ToArray() };
        }

        public static BigInteger Gray(BigInteger x)
        {
            return Unsigned(x, "x") ^ (x >> 1);
        }

        public static BigInteger Ungray(BigInteger g)
        {
            Unsigned(g, "g");
            foreach (int step in new[] { 1, 2, 4 }) g ^= g >> step;
            return g;
        }

        public static BigInteger Reverse(BigInteger x)
        {
            Unsigned(x, "x");
            x = ((x & 0x55) << 1) | ((x >> 1) & 0x55);
            x = ((x & 0x33) << 2) | ((x >> 2) & 0x33);
            return ((x & 0x0f) << 4) | ((x >> 4) & 0x0f);
        }

        // 指定された位置だけ、下から順に読む / 書く。
        public static BigInteger Gather(BigInteger x, BigInteger mask)
        {
            Unsigned(x, "x");
            Unsigned(mask, "mask");
            BigInteger result = 0, place = 1;
            for (; !mask.IsZero; mask = Clear(mask))
            {
                if (!(x & Isolate(mask)).IsZero) result |= place;
                place <<= 1;
            }
            return result;
        }

        public static BigInteger Scatter(BigInteger x, BigInteger mask)
        {
            Unsigned(x, "x");
            Unsigned(mask, "mask");
            BigInteger result = 0;
            for (; !mask.IsZero; mask = Clear(mask))
            {
                if (!x.IsEven) result |= Isolate(mask);
                x >>= 1;
            }
            return result;
        }

        public static BigInteger Morton(BigInteger x, BigInteger y)
        {
            return Scatter(Unsigned(x, "x", 4), 0x55) | Scatter(Unsigned(y, "y", 4), 0xaa);
        }

        public static SplitResult Split(BigInteger z)
        {
            return new SplitResult(Gather(z, 0x55), Gather(z, 0xaa));
        }

        /// <summary>各軸 4 ビットの閉長方形に含まれるキーを、昇順の連続区間 [先頭, 末尾] にまとめる。</summary>
        public static BigInteger[][] MortonRanges(BigInteger x0, BigInteger y0, BigInteger x1, BigInteger y1)
        {
            Unsigned(x0, "x0", 4); Unsigned(y0, "y0", 4);
            Unsigned(x1, "x1", 4); Unsigned(y1, "y1", 4);
            if (x0 > x1 || y0 > y1) throw new ArgumentOutOfRangeException("rectangle");

            var ranges = new List<BigInteger[]>();
            VisitMorton(ranges, x0, y0, x1, y1, 0, 0, 16, 0);
            return ranges.ToArray();
        }

        private static void VisitMorton(List<BigInteger[]> ranges,
            BigInteger x0, BigInteger y0, BigInteger x1, BigInteger y1,
            BigInteger x, BigInteger y, BigInteger size, BigInteger first)
        {
            if (x0 <= x && x + size - 1 <= x1 && y0 <= y && y + size - 1 <= y1)
            {
                BigInteger last = first + size * size - 1;
                BigInteger[] prev = ranges.Count == 0 ? null : ranges[ranges.Count - 1];
                if (prev != null && prev[1] + 1 == first) prev[1] = last;
                else ranges.Add(new[] { first, last });
                return;
            }
            // 交わる子区画だけを、次の桁対 (j, i) の順にたどる。
            BigInteger step = size / 2;
            BigInteger i0 = BigInteger.Max(0, x0 - x) / step;
            BigInteger j0 = BigInteger.Max(0, y0 - y) / step;
            for (BigInteger j = j0; j < 2 && y + j * step <= y1; j++)
                for (BigInteger i = i0; i < 2 && x + i * step <= x1; i++)
                    VisitMorton(ranges, x0, y0, x1, y1, x + i * step, y + j * step,
                        step, first + (j * 2 + i) * step * step);
        }

        // 区間 [0, i) の 1 の個数。i は 0〜8。
        public static BigInteger Rank(BigInteger x, BigInteger i)
        {
            if (i.Sign < 0 || i > 8) throw new ArgumentOutOfRangeException("i", "end");
            return Pop(Unsigned(x, "x") & ((BigInteger.One << (int)i) - 1));
        }

        // 0 から数えて k 番目の 1 の位置。無ければ −1。
        public static BigInteger Select(BigInteger x, BigInteger k)
        {
            if (k.Sign < 0) throw new ArgumentOutOfRangeException("k", "index");
            Unsigned(x, "x");
            while (!x.IsZero && k > 0)
            {
                x = Clear(x);
                k--;
            }
            return x.IsZero ? BigInteger.MinusOne : Zeros(x).Ctz;
        }

        public static BigInteger East(BigInteger board)
        {
            return (Unsigned(board, "board", 64) & 0x7f7f7f7f7f7f7f7fUL) << 1;
        }

        // G と P を各ビットでまとめて倍幅化。低い端では範囲内の P を保つ。
        public static BigInteger Add(BigInteger a, BigInteger b, BigInteger cin)
        {
            BigInteger local = Unsigned(a, "a") ^ Unsigned(b, "b");
            BigInteger g = a & b, p = local;
            foreach (int d in new[] { 1, 2, 4 })
            {
                g |= p & (g << d);
                p &= (p << d) | ((BigInteger.One << d) - 1);
            }
            BigInteger carries = g | (p & -Unsigned(cin, "cin", 1));
            return local ^ ((carries << 1) | cin);
        }

        public static BigInteger Clmul(BigInteger a, BigInteger b)
        {
            Unsigned(a, "a");
            Unsigned(b, "b");
            BigInteger product = 0;
            for (; !b.IsZero; b >>= 1)
            {
                if (!b.IsEven) product ^= a;
                a <<= 1;
            }
            return product;
        }

        // 教材用 CRC。1 バイト、MSB 先頭、生成多項式 x^3+x+1（1011）、初期値と最終 XOR は 0。
        public static BigInteger Crc3(BigInteger message)
        {
            BigInteger p = Clmul(message, 8);
            for (int d = 7; d >= 0; d--)
            {
                if (!(p & (new BigInteger(8) << d)).IsZero) p ^= new BigInteger(11) << d;
            }
            return p;
        }
    }
}
