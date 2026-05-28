const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '../../.data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

class JSONModel {
  constructor(collectionName, defaults = {}) {
    this.collectionName = collectionName;
    this.filePath = path.join(DATA_DIR, `${collectionName}.json`);
    this.defaults = defaults;
    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, JSON.stringify([], null, 2), 'utf-8');
    }
  }

  _read() {
    try {
      if (!fs.existsSync(this.filePath)) {
        return [];
      }
      const content = fs.readFileSync(this.filePath, 'utf-8');
      return JSON.parse(content || '[]');
    } catch (err) {
      console.error(`Error reading database file for ${this.collectionName}:`, err);
      return [];
    }
  }

  _write(data) {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error(`Error writing database file for ${this.collectionName}:`, err);
    }
  }

  _match(item, query) {
    if (!query || Object.keys(query).length === 0) return true;

    for (const key in query) {
      const queryVal = query[key];
      const itemVal = item[key];

      // Handle MongoDB specific queries like $gte, $lte, $regex, etc.
      if (queryVal && typeof queryVal === 'object' && !Array.isArray(queryVal)) {
        for (const op in queryVal) {
          const val = queryVal[op];
          if (op === '$gte') {
            if (!(new Date(itemVal) >= new Date(val))) return false;
          } else if (op === '$lte') {
            if (!(new Date(itemVal) <= new Date(val))) return false;
          } else if (op === '$gt') {
            if (!(new Date(itemVal) > new Date(val))) return false;
          } else if (op === '$lt') {
            if (!(new Date(itemVal) < new Date(val))) return false;
          } else if (op === '$regex') {
            const regex = new RegExp(val, queryVal['$options'] || '');
            if (!regex.test(itemVal || '')) return false;
          } else if (op === '$in') {
            if (!Array.isArray(val) || !val.includes(itemVal)) return false;
          } else if (op === '$ne') {
            if (itemVal === val) return false;
          }
        }
      } else {
        // Standard matching
        if (String(itemVal) !== String(queryVal)) {
          return false;
        }
      }
    }
    return true;
  }

  _applySort(results, sortSpec) {
    if (!sortSpec) return results;

    const key = Object.keys(sortSpec)[0];
    const order = sortSpec[key];

    return [...results].sort((a, b) => {
      let aVal = a[key];
      let bVal = b[key];

      if (key === 'date' || key === 'createdAt') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }

      if (aVal < bVal) return order === 1 ? -1 : 1;
      if (aVal > bVal) return order === 1 ? 1 : -1;
      return 0;
    });
  }

  _createQuery(results) {
    const query = {
      sort: (sortSpec) => this._createQuery(this._applySort(results, sortSpec)),
      limit: (n) => this._createQuery(results.slice(0, n)),
      then: (resolve, reject) => Promise.resolve(results).then(resolve, reject)
    };

    return query;
  }

  find(query = {}) {
    const items = this._read();
    const results = items.filter(item => this._match(item, query));
    return this._createQuery(results);
  }

  async findOne(query = {}) {
    const items = this._read();
    const match = items.find(item => this._match(item, query));
    return match || null;
  }

  async findById(id) {
    if (!id) return null;
    const items = this._read();
    const match = items.find(item => String(item._id) === String(id));
    return match || null;
  }

  async create(data) {
    const items = this._read();
    const newItem = {
      _id: Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15),
      ...this.defaults,
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    items.push(newItem);
    this._write(items);
    return newItem;
  }

  async findByIdAndUpdate(id, updateData, options = { new: true }) {
    const items = this._read();
    const index = items.findIndex(item => String(item._id) === String(id));
    if (index === -1) return null;

    // Handle $push or $pull for arrays
    let item = { ...items[index] };
    if (updateData.$push) {
      for (const field in updateData.$push) {
        if (!Array.isArray(item[field])) item[field] = [];
        item[field].push(updateData.$push[field]);
      }
      delete updateData.$push;
    }
    if (updateData.$pull) {
      for (const field in updateData.$pull) {
        if (Array.isArray(item[field])) {
          item[field] = item[field].filter(val => String(val) !== String(updateData.$pull[field]));
        }
      }
      delete updateData.$pull;
    }

    // Standard field updates
    item = {
      ...item,
      ...updateData,
      updatedAt: new Date().toISOString(),
    };

    items[index] = item;
    this._write(items);
    return item;
  }

  async findByIdAndDelete(id) {
    const items = this._read();
    const index = items.findIndex(item => String(item._id) === String(id));
    if (index === -1) return null;

    const [deletedItem] = items.splice(index, 1);
    this._write(items);
    return deletedItem;
  }

  async deleteMany(query = {}) {
    const items = this._read();
    const remaining = items.filter(item => !this._match(item, query));
    const deletedCount = items.length - remaining.length;
    this._write(remaining);
    return { deletedCount };
  }

  async countDocuments(query = {}) {
    const items = this._read();
    return items.filter(item => this._match(item, query)).length;
  }
}

module.exports = {
  JSONModel,
  User: new JSONModel('users', {
    categories: ['Food', 'Travel', 'Shopping', 'Bills', 'Health'],
    incomeSources: ['Salary', 'Freelance', 'Investments', 'Gifts'],
    currency: '$'
  }),
  Expense: new JSONModel('expenses'),
  Income: new JSONModel('incomes'),
  Budget: new JSONModel('budgets'),
  Notification: new JSONModel('notifications'),
  RecurringTransaction: new JSONModel('recurring_transactions')
};
