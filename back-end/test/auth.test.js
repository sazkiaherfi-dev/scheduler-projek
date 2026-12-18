const {
    createSessionToken,
    getSessionUserId,
    SESSION_COOKIE
} = require('../middleware/auth');

describe('Token autentikasi', () => {
    test('mengambil ID pengguna dari token bertanda tangan yang valid', () => {
        const token = createSessionToken(42);
        const request = {
            headers: { cookie: `${SESSION_COOKIE}=${token}` }
        };

        expect(getSessionUserId(request)).toBe(42);
    });

    test('menolak token yang kedaluwarsa atau dimodifikasi', () => {
        const expiredToken = createSessionToken(42, 0);
        const expiredRequest = {
            headers: { cookie: `${SESSION_COOKIE}=${expiredToken}` }
        };
        const modifiedRequest = {
            headers: { cookie: `${SESSION_COOKIE}=invalid.signature` }
        };

        expect(getSessionUserId(expiredRequest)).toBeNull();
        expect(getSessionUserId(modifiedRequest)).toBeNull();
    });
});
