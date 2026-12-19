export const meta = {
    name: 'OneStar-SkyTop',
    shortName: 'SkyTop',
    fidelity: 80,
    desc: '极简提取。每个时间点只保留最高音（主旋律），适合手动单音弹奏。',
    mergeChordWindowMs: 15
};

export function process(notes, logger) {
    if (!notes || !notes.length) return [];
    
    const result = [];
    let lastT = -9999;
    let highestNote = notes[0];

    for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.time - lastT > 10) {
            if (highestNote) result.push(highestNote);
            highestNote = n;
            lastT = n.time;
        } else {
            if (n.origMidi > highestNote.origMidi) {
                highestNote = n;
            }
        }
    }
    if (highestNote) result.push(highestNote);

    if (logger) logger(`[Top] 提取最高音：从 ${notes.length} 个音符精简为 ${result.length} 个`);
    return result;
}
