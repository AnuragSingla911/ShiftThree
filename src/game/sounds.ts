type SoundName = 'place' | 'move' | 'select' | 'tick' | 'urgent' | 'win' | 'draw' | 'timeout' | 'invalid'

export class SoundEngine {
  private context: AudioContext | null = null
  private enabled = true

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
  }

  isEnabled(): boolean {
    return this.enabled
  }

  unlock(): void {
    const context = this.getContext()
    if (context && context.state === 'suspended') {
      void context.resume()
    }
  }

  play(name: SoundName): void {
    if (!this.enabled) {
      return
    }
    const context = this.getContext()
    if (!context) {
      return
    }
    if (context.state === 'suspended') {
      void context.resume()
    }

    switch (name) {
      case 'place':
        this.tone(context, 420, 0.09, 'triangle', 0.08)
        this.tone(context, 640, 0.12, 'sine', 0.05, 0.04)
        break
      case 'move':
        this.tone(context, 320, 0.08, 'sine', 0.07)
        this.tone(context, 520, 0.12, 'triangle', 0.05, 0.05)
        break
      case 'select':
        this.tone(context, 540, 0.06, 'sine', 0.05)
        break
      case 'tick':
        this.tone(context, 760, 0.04, 'square', 0.025)
        break
      case 'urgent':
        this.tone(context, 880, 0.06, 'square', 0.045)
        break
      case 'win':
        this.tone(context, 523, 0.12, 'triangle', 0.07)
        this.tone(context, 659, 0.12, 'triangle', 0.07, 0.1)
        this.tone(context, 784, 0.18, 'triangle', 0.08, 0.2)
        this.tone(context, 1046, 0.28, 'sine', 0.06, 0.32)
        break
      case 'draw':
        this.tone(context, 392, 0.16, 'sine', 0.06)
        this.tone(context, 330, 0.22, 'sine', 0.05, 0.14)
        break
      case 'timeout':
        this.tone(context, 220, 0.18, 'sawtooth', 0.05)
        this.tone(context, 165, 0.28, 'sawtooth', 0.04, 0.12)
        break
      case 'invalid':
        this.tone(context, 180, 0.08, 'square', 0.03)
        break
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null
    }
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) {
      return null
    }
    if (!this.context) {
      this.context = new Ctor()
    }
    return this.context
  }

  private tone(
    context: AudioContext,
    frequency: number,
    duration: number,
    type: OscillatorType,
    gainValue: number,
    delay = 0,
  ): void {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const start = context.currentTime + delay
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, start)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + duration + 0.02)
  }
}

export const soundEngine = new SoundEngine()
