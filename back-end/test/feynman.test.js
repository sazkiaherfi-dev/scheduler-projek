describe('US-04: Feynman Notes', () => {
    const { prepareStudyCanvasNotes } = require('../routes/study-session-validation');

    test('menerima penjelasan dan bagian yang belum dipahami untuk Feynman', () => {
      const result = prepareStudyCanvasNotes('FEYNMAN', {
        topic: 'Fotosintesis',
        content: 'Tumbuhan mengubah cahaya menjadi energi.',
        gaps: 'Peran klorofil'
      });
      const savedNotes = JSON.parse(result.notes);

      expect(result.error).toBeUndefined();
      expect(savedNotes.topic).toBe('Fotosintesis SALAH');
      expect(savedNotes.content).toBe('Tumbuhan mengubah cahaya menjadi energi.');
      expect(savedNotes.gaps).toBe('Peran klorofil');
    });
});