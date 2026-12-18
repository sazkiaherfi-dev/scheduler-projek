function parseTaskDeadline(value) {
    if (typeof value !== 'string' || !value.trim()) return null;

    const deadlineText = value.trim();
    const datePrefix = /^(\d{4}-\d{2}-\d{2})(?:$|T)/.exec(deadlineText)?.[1];
    if (datePrefix) {
        const calendarDate = new Date(`${datePrefix}T00:00:00.000Z`);
        if (
            Number.isNaN(calendarDate.getTime()) ||
            calendarDate.toISOString().slice(0, 10) !== datePrefix
        ) {
            return null;
        }
    }

    const deadlineDate = new Date(deadlineText);
    return Number.isNaN(deadlineDate.getTime()) ? null : deadlineDate;
}

function prepareTaskInput(body) {
    const input = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
    const title = typeof input.title === 'string' ? input.title.trim() : '';

    if (!title) {
        return { error: 'Judul tugas wajib diisi' };
    }

    const deadlineDate = parseTaskDeadline(input.deadline);
    if (!deadlineDate) {
        return { error: 'Deadline tidak valid' };
    }

    const course = typeof input.course === 'string' ? input.course.trim() : '';
    const subject = typeof input.subject === 'string' ? input.subject.trim() : '';
    const description = typeof input.description === 'string' ? input.description.trim() : '';

    return {
        data: {
            title,
            deadlineDate,
            description: description || course || subject || 'Umum'
        }
    };
}

module.exports = {
    parseTaskDeadline,
    prepareTaskInput
};
