# Record It API

- [constructor](#constructor)
- [add](#add)
- [update](#update)
- [find](#find)
- [remove](#remove)
- [clear](#clear)
- [dump](#dump)

## constructor

```js
new Record(opts)
```

Creates a new collection. With no options, records live in memory only.

**Parameters**

- `opts` **object** (optional)
    - `opts.store` **string** — localStorage key to use. Activates persistence if `localStorage` is available; stored records are loaded on construction.
    - `opts.debug` **boolean** — show console logs (defaults to `false`)

```js
// in-memory collection
let pets = new Record();

// persisted collection
let pets = new Record({ store: "pets" });
```

If the stored data is corrupt or not an array, the collection starts empty.

## add

Add record(s) to the collection. A unique string `id` is generated if one is not provided.

**Parameters**

- `entry` **object | object[]** — record(s) to store

**Returns** the added record, or an array of records if multiple were added. Throws `TypeError` for non-object entries.

```js
// add a single record
let dog = pets.add({ name: "Yonkers", age: 5 });
// > { id: "14rj345k9", name: "Yonkers", age: 5 }

// add multiple records
let dogs = pets.add([{ name: "Yonkers" }, { name: "Biscuit" }]);
// > [{ id: "...", name: "Yonkers" }, { id: "...", name: "Biscuit" }]
```

## update

Update a record by `id`. The entry is merged into the existing record, so partial updates are fine.

**Parameters**

- `entry` **object** — must include an `id`; other fields overwrite the existing record's fields

**Returns** the updated record, or `false` if no record matches the id.

```js
// partial update by id
pets.update({ id: "14rj345k9", age: 6 });
// > { id: "14rj345k9", name: "Yonkers", age: 6 }
```

## find

Find records by id, by object filter, or return all.

**Parameters**

- `key` **string | number | object** (optional) — an id, or an object of fields to match

**Returns** an array of matching records (a copy — safe to mutate the array itself).

```js
// find all
let all = pets.find();

// find by id
let record = pets.find("14rj345k9");

// filter by object (all keys must match)
let dogs = pets.find({ type: "dog" });
```

> **Note:** if the filter object contains an `id` key, matching is by id only — other keys are ignored.

## remove

Remove record(s) from the collection using the same matching rules as `find`.

**Parameters**

- `entry` **string | number | object** — an id, or an object of fields to match

**Returns** the array of removed records (empty if nothing matched). Removing by no-arg or array is a no-op.

```js
// remove by id
let removed = pets.remove("14rj345k9");
// > [{ id: "14rj345k9", name: "Yonkers", age: 5 }]

// remove all records by type
let removed = pets.remove({ type: "cat" });
// > [{ id: "...", name: "Whiskers" }, { id: "...", name: "Mittens" }]
```

## clear

Remove all records from the collection. Returns nothing.

```js
pets.clear();
```

## dump

Download the collection as a `.json` file (browser only — uses `document` and `Blob`). The file is named after the store key, or `data.json` for in-memory collections.

```js
pets.dump(); // downloads "pets.json"
```
