import { load } from './splitbill.js';

const KEY = 'splitbill.text';
const EXAMPLE = `Ann 60 dinner
Bob 24.50 taxi
Cat 12 coffee for Ann, Cat`;

const $ = (id) => document.getElementById(id);
const money = (cents) => (cents / 100).toFixed(2);

function row(list, left, right, cls) {
  const li = document.createElement('li');
  const a = document.createElement('span');
  const b = document.createElement('span');
  a.textContent = left;
  b.textContent = right;
  if (cls) b.className = cls;
  li.append(a, b);
  list.append(li);
}

async function main() {
  const res = await fetch('./splitbill.wasm');
  if (!res.ok) throw new Error(`splitbill.wasm: HTTP ${res.status}`);
  const bytes = await res.arrayBuffer();
  let report = await load(bytes);
  const input = $('input');
  input.value = localStorage.getItem(KEY) ?? EXAMPLE;

  async function render() {
    localStorage.setItem(KEY, input.value);
    let out;
    try {
      out = report(input.value);
    } catch (err) {
      // A trap leaves the module in an unknown state, so start a fresh one.
      report = await load(bytes);
      out = { error: { line: 0, reason: err.message } };
    }
    const { ok, error } = out;
    $('error').textContent = error
      ? (error.line ? `Line ${error.line}: ` : '') + error.reason
      : '';
    $('results').hidden = !ok;
    if (!ok) return;
    $('total').textContent = money(ok.total);
    $('transfers').replaceChildren();
    $('people').replaceChildren();
    for (const t of ok.transfers) row($('transfers'), `${t.from} pays ${t.to}`, money(t.cents));
    if (!ok.transfers.length) row($('transfers'), 'Nobody owes anything', '');
    for (const p of ok.people) {
      row($('people'), `${p.name} · paid ${money(p.paid)}, share ${money(p.share)}`,
        (p.balance > 0 ? '+' : '') + money(p.balance), p.balance < 0 ? 'owes' : 'owed');
    }
  }

  input.addEventListener('input', render);
  await render();
}

main().catch((err) => { $('error').textContent = `Could not start: ${err.message}`; });
