    roar: v => { noise(1.3, .34 * v, 'lowpass', 900, 160, 0, 1.4, .08); tone('sawtooth', 110, 62, 1.2, .14 * v, 0, .06); tone('sawtooth', 165, 92, 1.1, .08 * v, .05, .06); },
    stomp: v => { tone('sine', 90, 40, .22, .22 * v); noise(.12, .1 * v, 'lowpass', 400, 120); },
    safe: v => { [523, 659, 784, 1047, 1319].forEach((f, k) => tone('triangle', f, f, .22, .12 * v, k * .08)); noise(.5, .06 * v, 'highpass', 4000, 9000, .3); },
    cljoin: v => { tone('triangle', 660, 990, .12, .1 * v); },
