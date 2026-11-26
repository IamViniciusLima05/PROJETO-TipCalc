/* TipCalc — gorjeta e divisão da conta, tudo em centavos para não errar o arredondamento */

const $ = (s) => document.querySelector(s);
const banco = {
  ler(k, padrao) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch { return padrao; } },
  salvar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem storage */ } }
};
const brl = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function centavos(t) {
  let s = String(t ?? '').replace(/[R$\s]/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0;
}

const PCTS = [0, 10, 12, 15, 18, 20, 25];
let estado = { pct: 10, outro: false, pessoas: 2, ...banco.ler('tc_prefs', {}) };

$('#pcts').innerHTML = PCTS.map((p) => `<button role="radio" data-pct="${p}">${p}%</button>`).join('') + '<button role="radio" class="outro-btn" data-pct="outro">Outra</button>';

function pctAtual() { return estado.outro ? Math.max(0, Math.min(100, parseFloat($('#outro').value) || 0)) : estado.pct; }
function calcular() {
  const conta = centavos($('#conta').value), pct = pctAtual(), n = estado.pessoas;
  // se a conta já tem os 10% de serviço, a gorjeta é calculada sobre o valor sem o serviço
  const base = $('#ja-inclui').checked ? Math.round(conta / 1.1) : conta;
  const gorjeta = Math.round((base * pct) / 100);
  const total = conta + gorjeta;
  let cada = Math.ceil(total / n);
  const arred = $('#arredondar').checked;
  if (arred) cada = Math.ceil(cada / 100) * 100; // próximo real inteiro
  return { conta, base, pct, gorjeta, total, cada, n, arred, sobra: cada * n - total };
}
function desenhar() {
  const r = calcular();
  document.querySelectorAll('[data-pct]').forEach((b) => b.setAttribute('aria-checked', estado.outro ? b.dataset.pct === 'outro' : +b.dataset.pct === estado.pct));
  $('#outro-box').hidden = !estado.outro;
  $('#pessoas').textContent = estado.pessoas;
  $('#menos').disabled = estado.pessoas <= 1;
  $('#r-pct').textContent = `${String(r.pct).replace('.', ',')}%${$('#ja-inclui').checked && r.pct ? ' sobre a conta sem o serviço' : ''}`;
  $('#r-gorjeta').textContent = brl(r.gorjeta);
  $('#r-total').textContent = brl(r.total);
  $('#r-pessoa').textContent = brl(r.n === 1 ? r.total : r.cada);
  $('#r-detalhe').textContent = r.n === 1 ? '' : r.arred && r.sobra > 0 ? `Arredondado: sobram ${brl(r.sobra)} de troco/gorjeta extra.` : r.sobra > 0 ? `Para fechar certinho, alguém paga ${brl(r.cada - r.sobra)}.` : '';
  banco.salvar('tc_prefs', { pct: estado.pct, outro: estado.outro, pessoas: estado.pessoas });
}

$('#pcts').addEventListener('click', (e) => {
  const b = e.target.closest('[data-pct]'); if (!b) return;
  if (b.dataset.pct === 'outro') { estado.outro = true; desenhar(); $('#outro').focus(); }
  else { estado.outro = false; estado.pct = +b.dataset.pct; desenhar(); }
});
$('#conta').addEventListener('input', desenhar);
$('#conta').addEventListener('blur', (e) => { const c = centavos(e.target.value); e.target.value = c ? (c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''; });
$('#outro').addEventListener('input', desenhar);
$('#arredondar').addEventListener('change', desenhar);
$('#ja-inclui').addEventListener('change', desenhar);
$('#menos').addEventListener('click', () => { estado.pessoas = Math.max(1, estado.pessoas - 1); desenhar(); });
$('#mais').addEventListener('click', () => { estado.pessoas = Math.min(99, estado.pessoas + 1); desenhar(); });
$('#limpar').addEventListener('click', () => { $('#conta').value = ''; $('#outro').value = ''; estado.outro = false; estado.pct = 10; estado.pessoas = 2; $('#arredondar').checked = false; $('#ja-inclui').checked = false; desenhar(); $('#conta').focus(); });
$('#copiar').addEventListener('click', async () => {
  const r = calcular();
  if (!r.conta) { toast('Digite o valor da conta'); return; }
  const txt = `🧾 Conta: ${brl(r.conta)}\n💁 Gorjeta (${r.pct}%): ${brl(r.gorjeta)}\n💰 Total: ${brl(r.total)}${r.n > 1 ? `\n👥 ${r.n} pessoas: ${brl(r.cada)} cada` : ''}`;
  try { await navigator.clipboard.writeText(txt); toast('Resumo copiado'); } catch { toast('Não foi possível copiar'); }
});

let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 2000); }

desenhar();
