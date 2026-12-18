const CANVAS_METHODS = ['BLURTING', 'FEYNMAN'];

function prepareStudyCanvasNotes(methodType, canvas) {
    if (!CANVAS_METHODS.includes(methodType)) {
        return { error: 'Data canvas hanya berlaku untuk sesi Blurting atau Feynman' };
    }
    if (!canvas || typeof canvas !== 'object' || Array.isArray(canvas)) {
        return { error: 'Data canvas tidak valid' };
    }

    const topic = typeof canvas.topic === 'string' ? canvas.topic.trim() : '';
    const content = typeof canvas.content === 'string' ? canvas.content : '';
    const gaps = typeof canvas.gaps === 'string' ? canvas.gaps : '';
    if (!content.trim()) {
        return { error: 'Catatan sesi tidak boleh kosong' };
    }
    if (topic.length > 200 || content.length > 15000 || gaps.length > 10000) {
        return { error: 'Topik atau catatan sesi melebihi batas karakter' };
    }

    const wordCount = content.trim().split(/\s+/).length;
    return {
        notes: JSON.stringify({ canvasVersion: 1, topic, content, gaps, wordCount })
    };
}

module.exports = { prepareStudyCanvasNotes };
