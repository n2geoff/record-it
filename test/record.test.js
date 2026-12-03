import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { Record } from "../src/record.js";

describe("Record", () => {
    let pets;

    beforeEach(() => {
        pets = new Record();
    });

    it("should create a collection", () => {
        expect(pets).toBeInstanceOf(Record);
        expect(pets.find().length).toBe(0);
    });

    it("should add records one-by-one", () => {
        let plato = pets.add({ name: "plato", type: "dog" });
        let socrates = pets.add({ id: "1", name: "socrates", type: "dog" });
        let hypatia = pets.add({ name: "hypatia", type: "cat" });

        expect(plato.name).toBe("plato");
        expect(socrates.name).toBe("socrates");
        expect(hypatia.name).toBe("hypatia");
        expect(pets.find().length).toBe(3);
    });

    it("should auto-generate string ids when not provided", () => {
        let plato = pets.add({ name: "plato" });
        let socrates = pets.add({ id: "1", name: "socrates" });

        expect(typeof plato.id).toBe("string");
        expect(plato.id.length).toBeGreaterThan(0);
        expect(socrates.id).toBe("1");
    });

    it("should add an array of records", () => {
        let added = pets.add([{ name: "plato" }, { name: "socrates" }]);

        expect(Array.isArray(added)).toBe(true);
        expect(added.length).toBe(2);
        expect(new Set(added.map((r) => r.id)).size).toBe(2);
        expect(pets.find().length).toBe(2);
    });

    it("should reject non-object entries", () => {
        expect(() => pets.add(null)).toThrow(TypeError);
        expect(pets.find().length).toBe(0);
    });

    it("should update a record by id (new reference)", () => {
        let plato = pets.add({ name: "plato" });

        // fresh object, matched by id only
        let updated = pets.update({ id: plato.id, age: 80 });

        expect(updated.age).toBe(80);
        expect(updated.name).toBe("plato");
    });

    it("should return false when updating unknown id", () => {
        expect(pets.update({ id: "nope" })).toBe(false);
    });

    it("should find a record by filter", () => {
        pets.add({ name: "plato", age: 80 });

        let found = pets.find({ age: 80 })[0];

        expect(found).toBeDefined();
        expect(found.name).toBe("plato");
    });

    it("should find a record by id", () => {
        let plato = pets.add({ name: "plato" });

        let found = pets.find(plato.id);

        expect(found.length).toBe(1);
        expect(found[0].name).toBe("plato");
    });

    it("should match id over all other keys in a filter", () => {
        let plato = pets.add({ name: "plato", age: 80 });

        // non-matching keys are ignored when id is present
        let found = pets.find({ id: plato.id, age: 99 });

        expect(found.length).toBe(1);
        expect(found[0].name).toBe("plato");
    });

    it("should find all matching records", () => {
        pets.add({ name: "plato", type: "dog" });
        pets.add({ name: "socrates", type: "dog" });
        pets.add({ name: "hypatia", type: "cat" });

        expect(pets.find({ type: "dog" }).length).toBe(2);
        expect(pets.find().length).toBe(3);
    });

    it("should not leak the internal array from find()", () => {
        pets.add({ name: "plato" });

        let all = pets.find();
        all.push({ name: "ghost" });
        all[0] = { id: "fake" };

        expect(pets.find().length).toBe(1);
    });

    it("should remove a record and return it", () => {
        pets.add({ name: "plato" });
        pets.add({ name: "hypatia" });

        let removed = pets.remove({ name: "hypatia" });

        expect(removed.length).toBe(1);
        expect(removed[0].name).toBe("hypatia");
        expect(pets.find().length).toBe(1);
    });

    it("should remove by id", () => {
        let plato = pets.add({ name: "plato" });

        let removed = pets.remove(plato.id);

        expect(removed.length).toBe(1);
        expect(pets.find().length).toBe(0);
    });

    it("should return empty array when nothing is removed", () => {
        expect(pets.remove()).toEqual([]);
        expect(pets.remove({ name: "ghost" })).toEqual([]);
    });

    it("should clear all records", () => {
        pets.add({ name: "plato" });
        pets.clear();

        expect(pets.find().length).toBe(0);
    });
});

describe("Record with storage", () => {
    let store;
    let pets;

    beforeEach(() => {
        // in-memory localStorage stub
        store = new Map();
        globalThis.localStorage = {
            getItem: (key) => (store.has(key) ? store.get(key) : null),
            setItem: (key, value) => store.set(key, String(value)),
        };

        pets = new Record({ store: "pets" });
    });

    afterEach(() => {
        delete globalThis.localStorage;
    });

    it("should persist records across instances", () => {
        pets.add({ name: "plato" });
        pets.add({ name: "socrates" });

        let loaded = new Record({ store: "pets" });

        expect(loaded.find().length).toBe(2);
        expect(loaded.find({ name: "socrates" }).length).toBe(1);
    });

    it("should recover from a corrupt store", () => {
        store.set("corrupt", "{{{not json");

        let broken = new Record({ store: "corrupt" });

        expect(broken.find().length).toBe(0);
    });

    it("should recover from a non-array store", () => {
        store.set("object", JSON.stringify({ id: 1 }));

        let broken = new Record({ store: "object" });

        expect(broken.find().length).toBe(0);
    });

    it("should save on every mutation", () => {
        const saved = () => JSON.parse(store.get("pets") || "[]");

        let plato = pets.add({ name: "plato" });
        expect(saved().length).toBe(1);

        pets.update({ id: plato.id, age: 80 });
        expect(saved()[0].age).toBe(80);

        pets.remove({ name: "plato" });
        expect(saved().length).toBe(0);

        pets.add({ name: "socrates" });
        pets.clear();
        expect(saved()).toEqual([]);
    });
});
