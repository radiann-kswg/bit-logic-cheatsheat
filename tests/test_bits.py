import random
import unittest
from itertools import product

from examples import bits as bit
from examples.lamps import lamp_orders


class BitTests(unittest.TestCase):
    def test_arithmetic(self):
        for n in range(16):
            self.assertEqual(bit.div5(n), n // 5)
        for n in range(256):
            self.assertEqual(bit.div7(n), n // 7)
            self.assertEqual(bit.times5(n), 5*n)
        rng = random.Random(52)
        for n in [0, 1, 6, 7, 8, 2**32 - 1] + [rng.getrandbits(32) for _ in range(4096)]:
            self.assertEqual(bit.mod7(n), n % 7)
        for a, b in product(range(256), repeat=2):
            self.assertEqual(bit.pixels(a, b), (min(255, a+b), (a+b+1)//2))
            for cin in (0, 1):
                self.assertEqual(bit.add(a, b, cin), a+b+cin)

    def check_lamps(self):
        for k in range(7):
            numeric, reflected = lamp_orders(k)
            expected = [x for x in range(64) if x.bit_count() == k]
            self.assertEqual(numeric, expected)
            self.assertEqual(sorted(reflected), expected)
            self.assertEqual(reflected, sorted(expected, key=bit.ungray))
            if k in (0, 6):
                self.assertEqual(len(reflected), 1)
                continue
            for x, y in zip(reflected, reflected[1:] + reflected[:1]):
                self.assertEqual((x ^ y).bit_count(), 2)
        numeric, reflected = lamp_orders(3)
        flips = [(x ^ y).bit_count() for x, y in zip(numeric, numeric[1:])]
        self.assertEqual([flips.count(d) for d in (2, 4, 6)], [14, 4, 1])
        self.assertEqual((len(reflected), reflected[-1], reflected[0]), (20, 35, 7))
        for bad in (-1, 7, True, "3"):
            with self.assertRaises((ValueError, TypeError)):
                lamp_orders(bad)

    def test_bits(self):
        self.check_lamps()
        for x in range(256):
            positions = [i for i in range(8) if x >> i & 1]
            first = 1 << positions[0] if positions else 0
            self.assertEqual(bit.lowest(x), (first, x-first))
            self.assertEqual(bit.pop(x), len(positions))
            self.assertEqual(bit.zeros(x), (8-x.bit_length(), positions[0] if positions else 8))
            self.assertEqual(bit.next(x), next((v for v in range(x+1, 256)
                                                if v.bit_count() == len(positions)), None))
            self.assertEqual(bit.reverse(x), int(f"{x:08b}"[::-1], 2))
            self.assertEqual(bit.ungray(bit.gray(x)), x)
            self.assertEqual((bit.gray(x) ^ bit.gray((x+1) % 256)).bit_count(), 1)
            for i in range(9):
                self.assertEqual(bit.rank(x, i), sum(p < i for p in positions))
                self.assertEqual(bit.select(x, i), (positions + [-1]*9)[i])

    def test_bytes_and_board(self):
        for word in range(65536):
            for target in (0, 44, 255):
                self.assertEqual(bit.has_byte(word, target), target in divmod(word, 256))
        rng = random.Random(52)
        for board in [0, 2**64-1] + [1 << i for i in range(64)] + [rng.getrandbits(64) for _ in range(512)]:
            expected = sum(1 << (i+1) for i in range(64) if i % 8 != 7 and board >> i & 1)
            self.assertEqual(bit.east(board), expected)

    def test_layout(self):
        for mask in range(256):
            positions = [i for i in range(8) if mask >> i & 1]
            for x in range(256):
                compact = sum(((x >> p) & 1) << i for i, p in enumerate(positions))
                self.assertEqual(bit.gather(x, mask), compact)
                self.assertEqual(bit.scatter(x, mask), sum(((x >> i) & 1) << p
                                                            for i, p in enumerate(positions)))

    def test_morton_rectangles(self):
        grid = {}
        for x, y in product(range(16), repeat=2):
            z = sum(((x >> i & 1) + 2*(y >> i & 1)) << (2*i) for i in range(4))
            self.assertEqual(bit.morton(x, y), z)
            self.assertEqual(bit.split(z), (x, y))
            grid[x, y] = z
        intervals = [(a, b) for a in range(16) for b in range(a, 16)]
        for (x0, x1), (y0, y1) in product(intervals, repeat=2):
            spans = bit.morton_ranges(x0, y0, x1, y1)
            self.assertTrue(all(a[1]+1 < b[0] for a, b in zip(spans, spans[1:])))
            self.assertEqual([z for a, b in spans for z in range(a, b+1)],
                             sorted(grid[x, y] for x in range(x0, x1+1) for y in range(y0, y1+1)))

    def test_polynomials(self):
        for a in range(256):
            crc = 0
            for i in reversed(range(8)):
                feedback = ((a >> i) & 1) ^ (crc >> 2)
                crc = ((crc << 1) & 7) ^ (3 if feedback else 0)
            self.assertEqual(bit.crc3(a), crc)
            for b in range(256):
                expected = 0
                for i in range(8):
                    if a >> i & 1:
                        expected ^= b << i
                self.assertEqual(bit.clmul(a, b), expected)

    def test_widths(self):
        for fn, widths in [(bit.div5, (4,)), (bit.div7, (8,)), (bit.mod7, (32,)),
                           (bit.times5, (8,)), (bit.pixels, (8, 8)), (bit.lowest, (8,)),
                           (bit.pop, (8,)), (bit.zeros, (8,)), (bit.next, (8,)),
                           (bit.has_byte, (16, 8)), (bit.gray, (8,)), (bit.ungray, (8,)),
                           (bit.reverse, (8,)), (bit.gather, (8, 8)), (bit.scatter, (8, 8)),
                           (bit.morton, (4, 4)), (bit.split, (8,)), (bit.morton_ranges, (4,)*4),
                           (bit.rank, (8, 4)), (bit.select, (8,)), (bit.east, (64,)),
                           (bit.add, (8, 8, 1)), (bit.clmul, (8, 8)), (bit.crc3, (8,))]:
            args = [0] * (2 if fn is bit.select else len(widths))
            for i, width in enumerate(widths):
                for bad in (-1, 1 << width, False, 0.0, None):
                    with self.assertRaises((TypeError, ValueError), msg=fn.__name__):
                        fn(*args[:i], bad, *args[i+1:])
        for fn, args in [(bit.select, (1, -1)), (bit.rank, (1, 9)),
                         (bit.morton_ranges, (0, 1, 1, 0))]:
            with self.assertRaises(ValueError):
                fn(*args)
