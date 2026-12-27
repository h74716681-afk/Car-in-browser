export class EngineAudio {
  private context?: AudioContext;
  private engine?: OscillatorNode;
  private engineGain?: GainNode;
  private tyre?: OscillatorNode;
  private tyreGain?: GainNode;

  async unlock() {
    if (!this.context) {
      const Context = window.AudioContext;
      this.context = new Context();
      const engineFilter = this.context.createBiquadFilter();
      engineFilter.type = "lowpass";
      engineFilter.frequency.value = 850;
      this.engineGain = this.context.createGain();
      this.engineGain.gain.value = 0;
      this.engine = this.context.createOscillator();
      this.engine.type = "sawtooth";
      this.engine.frequency.value = 55;
      this.engine.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.context.destination);
      this.engine.start();

      const tyreFilter = this.context.createBiquadFilter();
      tyreFilter.type = "highpass";
      tyreFilter.frequency.value = 900;
      this.tyreGain = this.context.createGain();
      this.tyreGain.gain.value = 0;
      this.tyre = this.context.createOscillator();
      this.tyre.type = "triangle";
      this.tyre.frequency.value = 1250;
      this.tyre.connect(tyreFilter);
      tyreFilter.connect(this.tyreGain);
      this.tyreGain.connect(this.context.destination);
      this.tyre.start();
    }
    if (this.context.state === "suspended") await this.context.resume();
  }

  update(speedKmh: number, throttle: number, drifting: boolean) {
    if (!this.context || !this.engine || !this.engineGain || !this.tyreGain) return;
    const now = this.context.currentTime;
    const speed = Math.max(0, Math.min(240, speedKmh));
    this.engine.frequency.setTargetAtTime(48 + speed * 2.25 + Math.max(0, throttle) * 22, now, 0.08);
    this.engineGain.gain.setTargetAtTime(0.012 + Math.max(0, throttle) * 0.035, now, 0.1);
    this.tyreGain.gain.setTargetAtTime(drifting ? 0.035 : 0, now, 0.06);
  }

  dispose() {
    this.engine?.stop();
    this.tyre?.stop();
    void this.context?.close();
    this.context = undefined;
  }
}
