    pop: v => { noise(.12, .32 * v, 'bandpass', 2400, 900, 0, 1.4, .002); tone('triangle', 1400, 500, .09, .12 * v); },
    out: v => { [660, 523, 392, 262].forEach((f, k) => tone('square', f, f * .97, .13, .1 * v, k * .1)); noise(.5, .2 * v, 'lowpass', 1800, 200, .05, 1); },
