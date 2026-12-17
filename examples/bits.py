"""ビット演算の応用 18 例。特記のない整数入力は符号なし 8 ビット。"""

from typing import NamedTuple


def _unsigned(n, width=8):
    if type(n) is not int:
        raise TypeError("expected an integer")
    if not 0 <= n < 1 << width:
        raise ValueError(f"expected an unsigned {width}-bit value")
    return n


def div5(n):
    return _unsigned(n, 4) * 13 >> 6


def div7(n):
    h = _unsigned(n) * 37 >> 8
    return (h + ((n - h) >> 1)) >> 2


def mod7(n):
    # 32 ビット入力の積から下位 64 ビットだけを取る。
    reciprocal = ((1 << 64) + 6) // 7
    low = _unsigned(n, 32) * reciprocal & ((1 << 64) - 1)
    return low * 7 >> 64


def times5(n):
    return (_unsigned(n) << 2) + n


class Pixels(NamedTuple):
    saturated: int
    average: int


def pixels(a, b):
    total = _unsigned(a) + _unsigned(b)
    return Pixels(min(total, 255), (a | b) - ((a ^ b) >> 1))


class Lowest(NamedTuple):
    bit: int
    rest: int


def lowest(x):
    _unsigned(x)
    return Lowest(x & -x, x & (x - 1))


def pop(x):
    pairs = _unsigned(x) - ((x >> 1) & 0x55)
    halves = (pairs & 0x33) + ((pairs >> 2) & 0x33)
    return (halves + (halves >> 4)) & 15


class Zeros(NamedTuple):
    clz: int
    ctz: int


def zeros(x):
    fill = _unsigned(x)
    for step in (1, 2, 4):
        fill |= fill >> step
    return Zeros(8 - pop(fill), pop(((x & -x) - 1) & 255))


def next(x):
    if not _unsigned(x):
        return None
    c = x & -x
    r = x + c
    return None if r > 255 else r | (((r ^ x) >> 2) // c)


def has_byte(word, target):
    """2 バイト中の一致の有無だけを調べる。位置マスクには使えない。"""
    z = _unsigned(word, 16) ^ (_unsigned(target) * 0x0101)
    return bool((z - 0x0101) & ~z & 0x8080)


def gray(x):
    return _unsigned(x) ^ (x >> 1)


def ungray(g):
    _unsigned(g)
    for step in (1, 2, 4):
        g ^= g >> step
    return g


def reverse(x):
    _unsigned(x)
    for step, mask in ((1, 0x55), (2, 0x33), (4, 0x0F)):
        x = ((x & mask) << step) | ((x >> step) & mask)
    return x


def gather(x, mask):
    _unsigned(x)
    _unsigned(mask)
    result, place = 0, 1
    while mask:
        if x & (mask & -mask):
            result |= place
        place <<= 1
        mask &= mask - 1
    return result


def scatter(x, mask):
    _unsigned(x)
    _unsigned(mask)
    result = 0
    while mask:
        if x & 1:
            result |= mask & -mask
        x >>= 1
        mask &= mask - 1
    return result


def morton(x, y):
    return scatter(_unsigned(x, 4), 0x55) | scatter(_unsigned(y, 4), 0xAA)


def split(z):
    return gather(z, 0x55), gather(z, 0xAA)


def morton_ranges(x0, y0, x1, y1):
    """閉長方形を覆う連続キーの閉区間を昇順で返す。"""
    side, b = 16, 2
    for v in (x0, y0, x1, y1):
        _unsigned(v, 4)
    if x0 > x1 or y0 > y1:
        raise ValueError("reversed rectangle")
    spans = []

    def visit(x, y, size, first):
        if x0 <= x and x + size <= x1 + 1 and y0 <= y and y + size <= y1 + 1:
            last = first + size * size - 1
            if spans and spans[-1][1] + 1 == first:
                spans[-1] = (spans[-1][0], last)
            else:
                spans.append((first, last))
            return
        # 次の桁対 (y, x) の順に、交わる子区画だけをたどる。
        step = size // b
        for j in range(max(0, (y0-y)//step), min(b, (y1-y)//step + 1)):
            for i in range(max(0, (x0-x)//step), min(b, (x1-x)//step + 1)):
                visit(x + i*step, y + j*step, step, first + (j*b + i)*step**2)

    visit(0, 0, side, 0)
    return spans


def rank(x, i):
    _unsigned(x)
    if type(i) is not int:
        raise TypeError("expected an integer")
    if not 0 <= i <= 8:
        raise ValueError("expected an end position from 0 to 8")
    return pop(x & ((1 << i) - 1))


def select(x, k):
    _unsigned(x)
    if type(k) is not int:
        raise TypeError("expected an integer")
    if k < 0:
        raise ValueError("negative index")
    while x and k:
        x &= x - 1
        k -= 1
    return zeros(x).ctz if x else -1


def east(board):
    return (_unsigned(board, 64) & 0x7F7F7F7F7F7F7F7F) << 1


def add(a, b, cin):
    """8 ビットの生成・伝播を倍幅化し、桁上げを含めて 9 ビットで返す。"""
    local = _unsigned(a) ^ _unsigned(b)
    g, p = a & b, local
    for step in (1, 2, 4):
        g |= p & (g << step)
        p &= (p << step) | ((1 << step) - 1)
    carries = g | (p & -_unsigned(cin, 1))
    return local ^ ((carries << 1) | cin)


def clmul(a, b):
    _unsigned(a)
    _unsigned(b)
    product = 0
    while b:
        if b & 1:
            product ^= a
        a <<= 1
        b >>= 1
    return product


def crc3(message):
    """1 バイト、MSB 先頭、生成多項式 x³+x+1、初期値と最終 XOR は 0。"""
    p = clmul(message, 8)
    for d in reversed(range(8)):
        if p & (8 << d):
            p ^= 0b1011 << d
    return p
