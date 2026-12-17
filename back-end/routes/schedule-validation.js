const VALID_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function validateTimeRange(startTime, endTime) {
    return TIME_REGEX.test(startTime) &&
        TIME_REGEX.test(endTime) &&
        startTime < endTime;
}

module.exports = {
    TIME_REGEX,
    VALID_DAYS,
    validateTimeRange
};
