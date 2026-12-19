"""6 灯のデモ。examples.bits の 08 と 11 を組み合わせる。"""

from .bits import gray, next as next_mask, pop


def lamp_orders(weight):
    if type(weight) is not int:
        raise TypeError("expected an integer weight")
    if not 0 <= weight <= 6:
        raise ValueError("expected 0..6")
    numeric, reflected = [], []
    x = (1 << weight) - 1
    while x is not None and x < 64:
        numeric.append(x)
        x = next_mask(x)
    for i in range(64):
        word = gray(i)
        if pop(word) == weight:
            reflected.append(word)
    return numeric, reflected
