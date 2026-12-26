const {ROLES} = require("../constants/roles");

describe("ROLES", () => {
    test("has the two role names", () => {
        expect(ROLES).toEqual({ROOT: "root", ADMIN:"admin"});
    });

    test("cannot be changes at runtime", () => {
        expect(Object.isFrozen(ROLES)).toBe(true);
    });
});