// ④ 項目定義・メッセージ定義・因子表から、テストケース（テストデータ）を機械的に作る。
// 外部ライブラリは使わない。
//
//   node 07_testgen/tools/gen-cases.js boundary   … 境界値・同値クラスのケースを表示
//   node 07_testgen/tools/gen-cases.js pairwise   … ペアワイズ（2 因子間の組み合わせを網羅）のケースを表示
//
// テスト（generated/04-*.spec.ts）からは関数として読み込んで使う。
const fs = require('node:fs');
const path = require('node:path');

const INPUTS = path.join(__dirname, '..', 'inputs');

/** 簡易 CSV 読み込み（ダブルクォートの中のカンマ・改行に対応） */
function readCsv(file) {
  const text = fs.readFileSync(path.join(INPUTS, file), 'utf8').replace(/^﻿/, '');
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((v) => v !== ''));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

/** メッセージ定義の {0} {1} を埋める */
function message(messages, id, ...args) {
  const m = messages.find((x) => x['メッセージID'] === id);
  if (!m) throw new Error(`メッセージ ${id} が定義されていません`);
  return m['文言'].replace(/\{(\d)\}/g, (_, n) => args[Number(n)]);
}

/**
 * 境界値・同値クラスのケースを作る。
 * 1 ケースで 1 項目だけを変え、他の項目は正常な値（BASE）のままにする。
 * expected が null なら「エラーにならない（確認画面へ進む）」、文字列ならそのエラーが出る。
 */
function boundaryCases() {
  const fields = readCsv('4-field-definition.csv');
  const msgs = readCsv('4-messages.csv');
  const cases = [];
  const add = (f, label, value, msgId, ...args) =>
    cases.push({
      id: `${f['項目ID']}-${cases.filter((c) => c.field === f['項目ID']).length + 1}`,
      field: f['項目ID'],
      title: `${f['項目名']}: ${label}`,
      value,
      expected: msgId ? message(msgs, msgId, f['項目名'], ...args) : null,
    });

  for (const f of fields) {
    const name = f['項目名'];
    const required = f['必須'] === '○';
    const min = Number(f['最小桁'] || 0);
    const max = Number(f['最大桁'] || 0);

    // 必須チェック（ラジオは初期値があるので空にできない）
    if (required && f['型'] !== 'ラジオ') add(f, '未入力', '', 'E001');
    if (!required && f['型'] !== 'ラジオ' && f['型'] !== '選択') add(f, '未入力（任意項目）', '', null);

    switch (f['型']) {
      case '半角数字':
        add(f, `${max}桁（境界・正常）`, '1'.repeat(max).replace(/^1/, '3'), null);
        add(f, `${min - 1}桁（境界・異常）`, '3'.repeat(min - 1), 'E003', min);
        add(f, `${max + 1}桁（境界・異常）`, '3'.repeat(max + 1), 'E003', max);
        add(f, '全角数字（文字種・異常）', '３'.repeat(max), 'E003', max);
        add(f, '英字を含む（文字種・異常）', 'A' + '3'.repeat(max - 1), 'E003', max);
        break;
      case '文字列':
        add(f, `${max}文字（境界・正常）`, 'あ'.repeat(max), null);
        add(f, `${max + 1}文字（境界・異常）`, 'あ'.repeat(max + 1), 'E002', max);
        break;
      case '全角カナ':
        add(f, `${max}文字（境界・正常）`, 'ア'.repeat(max), null);
        add(f, `${max + 1}文字（境界・異常）`, 'ア'.repeat(max + 1), 'E002', max);
        add(f, 'ひらがな（文字種・異常）', 'やまだ', 'E004');
        add(f, '半角カナ（文字種・異常）', 'ﾔﾏﾀﾞ', 'E004');
        break;
      case '日付':
        add(f, '存在する日付（正常）', '2000/02/29', null);
        add(f, '存在しない日付（異常）', '2001/02/29', 'E005');
        add(f, '区切りがハイフン（形式・異常）', '2000-01-31', 'E005');
        add(f, '0 埋めなし（形式・異常）', '2000/1/31', 'E005');
        break;
      case 'メール':
        add(f, `${max}文字（境界・正常）`, 'a'.repeat(max - 12) + '@example.com', null);
        add(f, `${max + 1}文字（境界・異常）`, 'a'.repeat(max - 11) + '@example.com', 'E002', max);
        add(f, '@ が無い（形式・異常）', 'yamada.example.com', 'E006');
        break;
      case '選択':
        for (const opt of f['選択肢'].split('/')) add(f, `${opt.split(':')[1]}（正常）`, opt.split(':')[0], null);
        break;
      default:
        break; // ラジオは組み合わせ（ペアワイズ）の方で扱う
    }
  }
  return cases;
}

/**
 * ペアワイズ法（オールペア法）: どの 2 因子を取り出しても、水準の組み合わせが必ず 1 回は出るケースを作る。
 * 全組み合わせ（3×3×2×2×2 = 72 通り）より大幅に少ない数で済む。
 * ここでは「全組み合わせの中から、まだ出ていないペアを一番多く含むものを順に選ぶ」素朴な方法を使う。
 */
function pairwiseCases() {
  const factors = readCsv('4-pairwise-factors.csv').map((r) => ({
    name: r['因子'],
    levels: Object.keys(r).filter((k) => k.startsWith('水準')).map((k) => r[k]).filter(Boolean),
  }));

  // 全組み合わせ
  let all = [[]];
  for (const f of factors) all = all.flatMap((c) => f.levels.map((l) => [...c, l]));

  const key = (i, a, j, b) => `${i}:${a}|${j}:${b}`;
  const pairsOf = (c) => {
    const ps = [];
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) ps.push(key(i, c[i], j, c[j]));
    return ps;
  };
  const uncovered = new Set(all.flatMap(pairsOf));
  const picked = [];
  while (uncovered.size) {
    let best = all[0], bestScore = -1;
    for (const c of all) {
      const s = pairsOf(c).filter((p) => uncovered.has(p)).length;
      if (s > bestScore) { best = c; bestScore = s; }
    }
    pairsOf(best).forEach((p) => uncovered.delete(p));
    picked.push(best);
  }
  return {
    total: all.length,
    cases: picked.map((c, n) => ({ id: `P${String(n + 1).padStart(2, '0')}`, ...Object.fromEntries(factors.map((f, i) => [f.name, c[i]])) })),
  };
}

module.exports = { readCsv, boundaryCases, pairwiseCases };

if (require.main === module) {
  const mode = process.argv[2] || 'boundary';
  if (mode === 'pairwise') {
    const { total, cases } = pairwiseCases();
    console.log(`全組み合わせ ${total} 通り → ペアワイズ ${cases.length} ケース`);
    console.table(cases);
  } else {
    const cases = boundaryCases();
    console.log(`境界値・同値クラス ${cases.length} ケース`);
    console.table(cases.map((c) => ({ ...c, value: c.value.length > 24 ? c.value.slice(0, 21) + '…' : c.value })));
  }
}
