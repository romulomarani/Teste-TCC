const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('script.js', 'utf8');

function createAppContext(storageData = {}) {
  const localData = new Map(Object.entries(storageData));
  const sessionData = new Map([['pf_user', 'admin']]);
  const elements = new Map();

  function createElement() {
    return {
      value: '',
      textContent: '',
      innerHTML: '',
      hidden: false,
      disabled: false,
      style: {},
      dataset: {},
      className: '',
      classList: {
        add() {},
        remove() {},
        toggle() {},
      },
      addEventListener() {},
      appendChild() {},
      setAttribute() {},
      focus() {},
    };
  }

  const document = {
    body: { style: {} },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement());
      return elements.get(id);
    },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    createElement,
    addEventListener() {},
  };

  const context = vm.createContext({
    document,
    window: { location: { href: '' } },
    localStorage: {
      getItem: key => localData.get(key) ?? null,
      setItem: (key, value) => localData.set(key, String(value)),
    },
    sessionStorage: {
      getItem: key => sessionData.get(key) ?? null,
      setItem: (key, value) => sessionData.set(key, String(value)),
      removeItem: key => sessionData.delete(key),
    },
    setTimeout: callback => { callback(); return 1; },
    clearTimeout() {},
    console,
    Date,
    Math,
    JSON,
    Number,
    Array,
    Object,
    String,
    parseInt,
    parseFloat,
    isNaN,
  });

  vm.runInContext(source, context, { filename: 'script.js' });
  return { context, localData };
}

async function run() {
  const users = [{
    username: 'admin',
    dogs: [
      { id: 1, name: 'Thor', color: '#2f80ed' },
      { id: 2, name: 'Luna', color: '#9b51e0' },
    ],
  }];

  const app = createAppContext({ pf_users: JSON.stringify(users) });
  assert.equal(vm.runInContext('initSession()', app.context), true);
  assert.equal(vm.runInContext('state.foodGrams', app.context), 180);

  vm.runInContext('state.foodGrams = 0; persistFeederState()', app.context);
  const restock = await vm.runInContext('apiRestock(200)', app.context);
  assert.equal(restock.success, true);
  assert.equal(restock.totalGrams, 200);
  assert.equal(vm.runInContext('state.currentUser.feeder.restockHistory.length', app.context), 1);

  const overflow = await vm.runInContext('apiRestock(101)', app.context);
  assert.equal(overflow.success, false);
  assert.equal(vm.runInContext('state.foodGrams', app.context), 200, 'não pode ultrapassar a capacidade');

  vm.runInContext('selectDog(2)', app.context);
  assert.equal(vm.runInContext('state.foodGrams', app.context), 200, 'trocar de pet não pode alterar o estoque');

  const insufficient = await vm.runInContext('apiFeed(250, 2)', app.context);
  assert.equal(insufficient.success, false);
  assert.equal(vm.runInContext('state.foodGrams', app.context), 200);

  const feed = await vm.runInContext('apiFeed(50, 2)', app.context);
  assert.equal(feed.success, true);
  assert.equal(feed.remainingGrams, 150);

  const persisted = JSON.parse(app.localData.get('pf_users'));
  assert.equal(persisted[0].feeder.foodGrams, 150);
  assert.equal(persisted[0].feeder.restockHistory[0].grams, 200);

  const reloaded = createAppContext({ pf_users: app.localData.get('pf_users') });
  assert.equal(vm.runInContext('initSession()', reloaded.context), true);
  assert.equal(vm.runInContext('state.foodGrams', reloaded.context), 150, 'o estoque deve sobreviver ao recarregamento');
  assert.equal(vm.runInContext('state.currentUser.feeder.restockHistory[0].grams', reloaded.context), 200);

  console.log('✓ reabastecimento, limites e persistência validados');
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
