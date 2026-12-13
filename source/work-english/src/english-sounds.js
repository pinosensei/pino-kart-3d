    eask: v => { tone('triangle', 784, 784, .1, .1 * v); tone('triangle', 1047, 1047, .16, .1 * v, .1); },
    eright: v => { [523, 659, 784, 1047].forEach((f, k) => tone('triangle', f, f, .14, .12 * v, k * .07)); },
    ewrong: v => { tone('sine', 392, 349, .22, .1 * v); tone('sine', 330, 294, .3, .09 * v, .18); },
