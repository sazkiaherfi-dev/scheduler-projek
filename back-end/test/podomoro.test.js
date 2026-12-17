describe('US-03: Pomodoro Timer', () => {
  const {
    formatPomodoroTime,
    getNextPomodoroMode,
    getPomodoroRemainingMs,
    isValidPomodoroDuration
  } = require('../js/timer');

  test('menerima durasi bulat dalam rentang 1–180 menit', () => {
    expect(isValidPomodoroDuration('1')).toBe(true);
    expect(isValidPomodoroDuration('180')).toBe(true);
    expect(isValidPomodoroDuration('25')).toBe(true);
  });

  test('menolak input kosong, pecahan, dan durasi di luar rentang', () => {
    expect(isValidPomodoroDuration('')).toBe(false);
    expect(isValidPomodoroDuration('abc')).toBe(false);
    expect(isValidPomodoroDuration('1.5')).toBe(false);
    expect(isValidPomodoroDuration(0)).toBe(false);
    expect(isValidPomodoroDuration(-5)).toBe(false);
    expect(isValidPomodoroDuration(181)).toBe(false);
  });

  test('menghitung sisa waktu dari timestamp dan tidak turun di bawah nol', () => {
    expect(getPomodoroRemainingMs(12_500, 10_000)).toBe(2_500);
    expect(getPomodoroRemainingMs(9_000, 10_000)).toBe(0);
    expect(formatPomodoroTime(59_001)).toBe('01:00');
    expect(formatPomodoroTime(58_000)).toBe('00:58');
  });

  test('menyarankan istirahat panjang setiap empat sesi fokus', () => {
    expect(getNextPomodoroMode('FOCUS', 3)).toBe('SHORT_BREAK');
    expect(getNextPomodoroMode('FOCUS', 4)).toBe('LONG_BREAK');
    expect(getNextPomodoroMode('SHORT_BREAK', 4)).toBe('FOCUS');
    expect(getNextPomodoroMode('LONG_BREAK', 8)).toBe('FOCUS');
  });
});