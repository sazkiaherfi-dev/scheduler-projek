const {
    VALID_DAYS,
    validateTimeRange
} = require('../routes/schedule-validation');

describe('Validasi jadwal kuliah', () => {
    test('menerima rentang waktu yang valid', () => {
        expect(validateTimeRange('08:00', '10:30')).toBe(true);
    });

    test('menolak format atau urutan waktu yang tidak valid', () => {
        expect(validateTimeRange('10:30', '08:00')).toBe(false);
        expect(validateTimeRange('8:00', '10:00')).toBe(false);
        expect(validateTimeRange('25:00', '26:00')).toBe(false);
    });

    test('menerima hanya nama hari Indonesia yang didukung', () => {
        expect(VALID_DAYS).toEqual([
            'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'
        ]);
    });
});
