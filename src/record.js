/*! Record It v0.9.9 | MIT | https://github.com/n2geoff/record.js */
/*
 * Record It
 *
 * A dead-simple object collection library
 */
export class Record {
    /**
     * @constructor
     *
     * @example
     * // create a new record (in-memory)
     * let pets = new Record();
     *
     * @example
     * // create a new record (localStorage)
     * let pets = new Record({"store": "pets"});
     *
     * @param {object} opts
     * @param {object} opts.store - localStorage ID to use
     * @param {object} opts.debug - show console logs
     */
    constructor(opts) {
        // define options
        this.store = (opts || {}).store;
        this.debug = (opts || {}).debug || false;

        // initialize the collection
        this.records = [];

        // get stored records, merge as needed
        if (this.store && localStorage) {
            this._log("Initializing localStorage for " + this.store);

            let existing = this._load() || [];
            this.records = [...existing];
        }
    }

    /**
     * Supresses logs based on this.debug value
     *
     * @private
     */
    _log() {
        if (this.debug) {
            console.log(...arguments);
        }
    }

    /**
     * Add record(s) to collection creating a pseudo unique id if
     * one not provided
     *
     * @example
     * // add pet to collection
     * let dog = pets.add({"name": "Yonkers", "age": 5});
     * // > {"id": "14rj345k9", "name": "Yonkers", "age": 5}
     *
     * @example
     * // add multiple pets
     * let dogs = pets.add([{"name": "Yonkers"}, {"name": "Biscuit"}]);
     * // > [{"id": "...", "name": "Yonkers"}, {"id": "...", "name": "Biscuit"}]
     *
     * @param {Object|Array<Object>} entry - object(s) you want to store
     * @returns {Object|Array<Object>} entry/entries added
     */
    add(entry) {

        // normalize to array of entries
        let entries = Array.isArray(entry) ? entry : [entry];

        // validate and add each entry
        let added = entries.map((item) => {

            // sanity check
            if (!item || typeof item !== "object") {
                throw new TypeError("add() expects an object");
            }

            // add id if not provided
            if (!item.id) {
                item.id = this._id();
            }

            // add entry to records collection
            this.records.push(item);

            // return added entry
            return item;
        });

        // save to storage
        this._save();

        // return single entry if one was added
        return added.length === 1 ? added[0] : added;
    }

    /**
     * Updates a Record by id (merges with existing record)
     *
     * @example
     * // update pet by id
     * pets.update({"id": "14rj345k9", "age": 6});
     * // > {"id": "14rj345k9", "name": "Yonkers", "age": 6}
     *
     * @param {Object} entry - record to update (must include id)
     * @returns {Object|boolean} updated record, or false if not found
     */
    update(entry) {

        // find entry index by id
        let idx = this.records.findIndex((record) => {
            return record.id === entry.id;
        });

        // sanity check
        if (idx !== -1) {

            // merge update into existing record
            this.records[idx] = { ...this.records[idx], ...entry };

            // save to storage
            this._save();

            return this.records[idx];

        } else {
            return false;
        }
    }

    /**
     * Finds records in collection by id or object filter.
     *
     * @example
     * // find all
     * let all = collection.find();
     *
     * @example
     * // find by id
     * let record = collection.find(1);
     *
     * @example
     * // filter by object
     * let dogs = collection.find({"type": "dog"});
     *
     * @param {string|number} key - (optional) by id, or object
     * @returns {array} matching records
     */
    find(key) {

        // return all records (copy, not internal array)
        if (!key) {
            return [...this.records];
        }

        // find by id
        if (typeof key === "string" || typeof key === "number") {
            return this.records.filter((record) => {
                return record.id === key;
            });
        }

        // filter by
        let value = Object.keys(key);

        // filter records for value
        return this.records.filter((record) => {

            // id trumps all
            if (value.indexOf("id") !== -1) {
                return record.id === key.id;
            }

            return value.every((val) => {
                return record[val] === key[val];
            });
        });

    }

    /**
     * Remove record(s) from collection.  Leverages same functionality as `find`
     *
     * @example
     * // remove all records by type
     * let removed = collection.remove({"type": "cat"});
     * // > [{"id": "...", "name": "Whiskers", "type": "cat"}, {"id": "...", "name": "Mittens", "type": "cat"}]
     *
     * @param {any} entry - (optional)
     *
     * @returns {array} records removed
     */
    remove(entry) {

        // sanity check, nothing removed
        if (!entry || Array.isArray(entry)) {
            this._log(console.error("remove() accepts a single object"));
            return [];
        }

        // find matching records
        let entries = this.find(entry);

        // remove all matching records
        this.records = this.records.filter((item) => !entries.includes(item));

        // save to storage
        this._save();

        // return records removed
        return entries;
    }

    clear() {
        // erase records to empty array
        this.records = [];

        // save to storage
        this._save();
    }

    /**
     * Generate a pseudo unique string id
     *
     * @private
     *
     * @returns {string} id
     * @memberof Record
     */
    _id() {
        // prefer native UUID when available
        if (typeof crypto !== "undefined" && crypto.randomUUID) {
            return crypto.randomUUID();
        }

        // fallback
        return Math.random().toString(36).slice(2);
    }

    /**
     * save a record to storage if available
     *
     * @private
     *
     * @memberof Record
     */
    _save() {
        if (this.store && localStorage) {
            localStorage.setItem(this.store, JSON.stringify(this.records));
        }
    }

    /**
     * load records from storage if exists
     *
     * @private
     *
     * @returns {array} of loaded records
     * @memberof Record
     */
    _load() {
        if (this.store && localStorage) {
            try {
                // parse stored records
                let data = JSON.parse(localStorage.getItem(this.store));

                // sanity check
                return Array.isArray(data) ? data : null;

            } catch (e) {
                this._log("record.js: corrupt store, resetting", e);
                return null;
            }
        }
    }

    /**
     * Dumps data to JSON file
     *
     * Uses 'store' as file name with a '.json' extension
     *
     * @return {object} JSON Object of records
     */
    dump() {
        function download(filename, content) {
            let a = document.createElement("a");
            let file = new Blob([content], { type: "application/json" });
            a.href = URL.createObjectURL(file);
            a.download = filename;
            a.click();
        }

        download(`${this.store || "data"}.json`, JSON.stringify(this.records, null, 4));
    }
}
