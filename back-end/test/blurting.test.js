describe('US-05: Blurting Canvas', () => {
  const { prepareStudyCanvasNotes } = require('../routes/study-session-validation');

  test('menyimpan catatan Blurting dalam format sesi yang dipakai aplikasi', () => {
    const result = prepareStudyCanvasNotes('BLURTING', {
      topic: '  Biologi ',
      content: 'Sel menyimpan informasi genetik.'
    });
    const savedNotes = JSON.parse(result.notes);

    expect(result.error).toBeUndefined();
    expect(savedNotes.topic).toBe('Biologi');
    expect(savedNotes.content).toBe('Sel menyimpan informasi genetik.');
    expect(savedNotes.wordCount).toBe(4);
    expect(savedNotes.gaps).toBe('');
  });
});