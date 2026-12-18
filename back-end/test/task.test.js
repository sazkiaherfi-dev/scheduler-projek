const { prepareTaskInput } = require('../routes/task-validation');

describe('Validasi input tugas', () => {
    test('merapikan data tugas dan memakai mata kuliah sebagai deskripsi', () => {
        const result = prepareTaskInput({
            title: '  Tugas Web  ',
            deadline: '2025-03-10',
            course: '  Pemrograman Web '
        });

        expect(result.error).toBeUndefined();
        expect(result.data.title).toBe('Tugas Web');
        expect(result.data.description).toBe('Pemrograman Web');
        expect(result.data.deadlineDate.toISOString()).toBe('2025-03-10T00:00:00.000Z');
    });

    test('menolak judul kosong dan tanggal yang tidak valid', () => {
        expect(prepareTaskInput({ title: '  ', deadline: '2025-03-10' }).error)
            .toBe('Judul tugas wajib diisi');
        expect(prepareTaskInput({ title: 'Tugas', deadline: '2025-02-30' }).error)
            .toBe('Deadline tidak valid');
    });
});
