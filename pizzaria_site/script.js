// script.js — versão sem botão "Atualizar Carrinho"
// Telefone para WhatsApp
const PHONE_NUMBER = '5561994100515';

const toNumber = v => Number(v || 0);
const fmt = v => Number(v).toFixed(2).replace('.', ',');

/* ---------- Helpers ---------- */
function getSabores() {
  return Array.from(document.querySelectorAll('.menu-item')).map(mi => ({
    name: mi.dataset.name,
    price: toNumber(mi.dataset.price)
  }));
}

function populateMetadeSelects(mi) {
  if (mi.querySelector('.meia1')) return;

  const container = document.createElement('div');
  container.className = 'metade-selects';
  container.style.marginTop = '8px';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.gap = '6px';

  const sel1 = document.createElement('select');
  sel1.className = 'meia1';
  sel1.innerHTML = '<option value="">Selecione metade 1</option>';

  const sel2 = document.createElement('select');
  sel2.className = 'meia2';
  sel2.innerHTML = '<option value="">Selecione metade 2</option>';

  const sabores = getSabores();
  sabores.forEach(s => {
    const o1 = document.createElement('option');
    o1.value = s.name;
    o1.textContent = s.name;
    o1.dataset.preco = s.price;

    const o2 = o1.cloneNode(true);

    sel1.appendChild(o1);
    sel2.appendChild(o2);
  });

  container.appendChild(sel1);
  container.appendChild(sel2);

  const hidden = mi.querySelector('.mi-qty');
  if (hidden) mi.insertBefore(container, hidden);
  else mi.appendChild(container);

  sel1.addEventListener('change', atualizarResumoUI);
  sel2.addEventListener('change', atualizarResumoUI);
}

/* ---------- Visuais ---------- */
function atualizarPizzaVisual(mi) {
  const q = toNumber(mi.querySelector('.mi-qty').value);
  mi.classList.toggle('active', q > 0);
  const disp = mi.querySelector('.qty-value');
  if (disp) disp.textContent = q;
}
function atualizarBebidaVisual(di) {
  const q = toNumber(di.querySelector('.drink-qty').value);
  di.classList.toggle('active', q > 0);
  const disp = di.querySelector('.drink-qty-value');
  if (disp) disp.textContent = q;
}

/* ---------- Preço Unitário ---------- */
function precoUnitarioPizza(mi) {
  const tipo = mi.querySelector('.half-select')?.value || "inteira";
  if (tipo === "inteira") return toNumber(mi.dataset.price);

  const findPrice = n => {
    const el = Array.from(document.querySelectorAll('.menu-item')).find(x => x.dataset.name === n);
    return el ? toNumber(el.dataset.price) : 0;
  };

  const m1 = mi.querySelector('.meia1')?.value || mi.dataset.name;
  const m2 = mi.querySelector('.meia2')?.value || mi.dataset.name;

  return Math.max(findPrice(m1), findPrice(m2));
}

/* ---------- Cálculo ---------- */
function calcularCarrinho() {
  const linhas = [];
  let subtotal = 0;

  document.querySelectorAll('.menu-item').forEach(mi => {
    const qtd = toNumber(mi.querySelector('.mi-qty')?.value);
    if (!qtd) return;

    const tipo = mi.querySelector('.half-select')?.value || "inteira";
    let descricao = "";

    if (tipo === "inteira") {
      descricao = mi.dataset.name;
    } else {
      const m1 = mi.querySelector('.meia1')?.value || mi.dataset.name;
      const m2 = mi.querySelector('.meia2')?.value || mi.dataset.name;
      descricao = `½ ${m1} + ½ ${m2}`;
    }

    const baseUnit = precoUnitarioPizza(mi);

    const bordaSel = mi.querySelector('.borda-select');
    const bordaPreco = bordaSel ? toNumber(bordaSel.selectedOptions[0]?.dataset.preco) : 0;
    const bordaNome = bordaSel ? bordaSel.value : "";

    const unit = baseUnit + bordaPreco;

    subtotal += unit * qtd;
    let descCompleta = descricao;

    if (bordaNome) descCompleta += ` (Borda: ${bordaNome} +R$ ${fmt(bordaPreco)})`;

    linhas.push({ descricao: descCompleta, qtd, unit });
  });

  document.querySelectorAll('.drink-item').forEach(di => {
    const qtd = toNumber(di.querySelector('.drink-qty')?.value);
    if (!qtd) return;

    const nome = di.dataset.name;
    const preco = toNumber(di.dataset.price);

    subtotal += qtd * preco;
    linhas.push({ descricao: nome, qtd, unit: preco });
  });

  let taxa = 0;
  const tipoEntrega = document.querySelector('#tipoEntrega')?.value;

  if (tipoEntrega === "entrega") {
    const op = document.querySelector('#regiao')?.selectedOptions[0];
    taxa = op ? toNumber(op.dataset.taxa) : 0;
  }

  return { linhas, subtotal, taxa, total: subtotal + taxa };
}

/* ---------- Atualiza Resumo ---------- */
function atualizarResumoUI() {
  const { linhas, subtotal, taxa, total } = calcularCarrinho();

  document.querySelector('#itensResumo').textContent =
    linhas.length ? `Itens: ${linhas.map(l => `${l.qtd}x ${l.descricao}`).join(', ')}` : "Itens: —";

  document.querySelector('#taxaResumo').textContent = `Taxa: R$ ${fmt(taxa)}`;
  document.querySelector('#totalResumo').innerHTML = `<strong>Total: R$ ${fmt(total)}</strong>`;
}

/* ---------- Mensagem Whats ---------- */
function montarMensagem() {
  const { linhas, subtotal, taxa, total } = calcularCarrinho();
  if (!linhas.length) return null;

  const nome = document.querySelector('#nome')?.value || "—";
  const tel = document.querySelector('#telefone')?.value || "—";

  let texto = `Pedido - Pizza César\nNome: ${nome}\nTelefone: ${tel}\n\nItens:\n`;

  linhas.forEach(l => {
    texto += `- ${l.qtd}x ${l.descricao} — R$ ${fmt(l.unit)}\n`;
  });

  texto += `\nSubtotal: R$ ${fmt(subtotal)}`;
  texto += `\nTaxa: R$ ${fmt(taxa)}`;
  texto += `\n*Total: R$ ${fmt(total)}*\n`;

  const tipoEntrega = document.querySelector('#tipoEntrega')?.value;
  texto += `\nTipo: ${tipoEntrega}`;

  if (tipoEntrega === "entrega") {
    texto += `\nEndereço: ${document.querySelector('#endereco')?.value || "—"}`;
  }

  texto += `\nPagamento: ${document.querySelector('#pagamento')?.value || "—"}`;

  return texto;
}

/* ---------- Enviar WhatsApp ---------- */
function enviarWhats(msg) {
  const link = `https://wa.me/${PHONE_NUMBER}?text=${encodeURIComponent(msg)}`;
  window.open(link, "_blank");
}

/* ---------- Eventos ---------- */
function bindUI() {

  // remover qualquer clique no botão atualizar carrinho (caso ainda exista no HTML)
  const btn = document.querySelector('#btnAddCart');
  if (btn) btn.style.display = "none";

  // Finalizar Pedido
  document.querySelector('#btnFinalizar')?.addEventListener('click', e => {
    e.preventDefault();

    const nome = document.querySelector('#nome')?.value.trim();
    const tel = document.querySelector('#telefone')?.value.trim();
    if (!nome || !tel) return alert("Preencha nome e telefone!");

    const msg = montarMensagem();
    if (!msg) return alert("Carrinho vazio!");

    enviarWhats(msg);
  });

  // + / -
  document.addEventListener('click', e => {
    if (e.target.matches('.plus') || e.target.matches('.minus')) {
      const mi = e.target.closest('.menu-item');
      const inpt = mi.querySelector('.mi-qty');
      if (e.target.matches('.plus')) inpt.value = toNumber(inpt.value) + 1;
      else inpt.value = Math.max(0, toNumber(inpt.value) - 1);

      atualizarPizzaVisual(mi);
      atualizarResumoUI();
    }

    if (e.target.matches('.drink-plus') || e.target.matches('.drink-minus')) {
      const di = e.target.closest('.drink-item');
      const inpt = di.querySelector('.drink-qty');
      if (e.target.matches('.drink-plus')) inpt.value = toNumber(inpt.value) + 1;
      else inpt.value = Math.max(0, toNumber(inpt.value) - 1);

      atualizarBebidaVisual(di);
      atualizarResumoUI();
    }
  });

  // metade/inteira
  document.addEventListener('change', e => {
    if (e.target.matches('.half-select')) {
      const mi = e.target.closest('.menu-item');
      if (e.target.value === 'metade') populateMetadeSelects(mi);
      else mi.querySelector('.metade-selects')?.remove();
    }

    if (
      e.target.matches('.borda-select') ||
      e.target.matches('.meia1') ||
      e.target.matches('.meia2')
    ) {
      atualizarResumoUI();
    }

    if (e.target.matches('#tipoEntrega') || e.target.matches('#regiao')) {
      atualizarResumoUI();
    }
  });
}

/* ---------- Inicialização ---------- */
window.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.menu-item').forEach(atualizarPizzaVisual);
  document.querySelectorAll('.drink-item').forEach(atualizarBebidaVisual);
  atualizarResumoUI();
  bindUI();
});
