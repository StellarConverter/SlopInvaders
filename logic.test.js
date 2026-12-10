const  { Poof, SlopFace, Bullet, PlayerAvatar } = require('./logic');

describe('Class Constructor Tests', () =>
{
    test('Poof constructor test', () =>
    {
        expect(() =>
        {
            new Poof();
        }).not.toThrow();
    });

    test('SlopFace constructor test', () =>
    {
        expect(() =>
        {
            new SlopFace();
        }).not.toThrow();
    });

    test('Bullet constructor test', () =>
    {
        expect(() =>
        {
            new Bullet();
        }).not.toThrow();
    });

    test('PlayerAvatar constructor test', () =>
    {
        expect(() =>
        {
            new PlayerAvatar();
        }).not.toThrow();
    });
});


