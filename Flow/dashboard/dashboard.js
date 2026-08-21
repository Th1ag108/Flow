// dashboard.js

const KEY_TX = 'flow-transacoes';
const KEY_BAL = 'flow-saldo';
const USERS_KEY = 'Flow_usuario';
const USER_CURRENT_KEY = 'Flow_usuarioatual';
const CHAVE_USUARIOS = USERS_KEY;
const CHAVE_USUARIO_ATUAL = USER_CURRENT_KEY;

function obterUsuarioAtual() {
  try {
    const email = localStorage.getItem(CHAVE_USUARIO_ATUAL);
    if (!email) return null;
    const usuarios = JSON.parse(localStorage.getItem(CHAVE_USUARIOS) || '[]');
    return usuarios.find(u => (u.email || '').toLowerCase() === (email || '').toLowerCase()) || null;
  } catch (err) {
    console.error('Erro lendo usuário atual:', err);
    return null;
  }
}

function renderizarUsuario() {
  const el = document.getElementById('welcome');
  if (!el) return;
  const usuario = obterUsuarioAtual();
  if (usuario && usuario.name) el.textContent = `Bem vindo, ${usuario.name}`;
  else el.textContent = 'Bem vindo';
}

const formatCurrency = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// filtro dos inputs do saldo e receita do usuario
function parsearMoeda(input) {
  if (input == null) return NaN;
  const s = String(input).replace(/\s/g, '')
    .replace('R$', '')
    .replace(/\./g, '')
    .replace(',', '.')
    .replace(/[^\d.-]/g, '');
  return s === '' ? NaN : parseFloat(s);
}

// inserir a data atual automaticamente
const hoje = d => {
  const dt = new Date(d || Date.now());
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

// variáveis de mais importantes (estado da conta bancaria)
let transacoes = [];
let saldo = 0;
// filtros globais
let currentFilterType = 'todo';
let currentFilterCategoria = 'todo';

// vai carregar o estado que esta saldo mo LocalStorage
function carregarEstado() {
  try {
    transacoes = JSON.parse(localStorage.getItem(KEY_TX) || '[]');
  } catch (err) {
    console.error('Erro lendo transações:', err);
    transacoes = [];
  }
  const rawBal = localStorage.getItem(KEY_BAL);
  const b = rawBal !== null ? parseFloat(rawBal) : NaN;
    saldo = Number.isFinite(b) ? b : (parsearMoeda(document.getElementById('saldo')?.innerText) || 0);
}

// esse vai salvar os dados no LocalStorage
function salvarEstado() {
  try {
    localStorage.setItem(KEY_TX, JSON.stringify(transacoes));
    localStorage.setItem(KEY_BAL, String(saldo));
  } catch (err) {
        console.error('Erro salvando estado:', err);
  }
}

// vai autalizar o saldo na tela
function renderizarSaldo() {
  const el = document.getElementById('saldo');
  if (!el) return;
  el.innerText = formatCurrency(saldo);
}

// vai atualizatr a lista de transações
function renderizarTransacoes() {
  const container = document.getElementById('transacoes');
  if (!container) return;
  container.innerHTML = '';
  for (let i = transacoes.length - 1; i >= 0; i--) {
    const t = transacoes[i];
    // aplicar filtros atuais
    const isExpense = Number(t.amount) < 0;
    if (currentFilterType === 'income' && isExpense) continue;
    if (currentFilterType === 'expense' && !isExpense) continue;
    if (currentFilterCategoria && currentFilterCategoria !== 'todo') {
      const cat = (t.category || '').toString().toLowerCase();
      if (cat !== currentFilterCategoria) continue;
    }
    const node = document.createElement('div');
    node.className = 'tx';
    node.innerHTML = `
      <div class="tx-amount">${t.amount < 0 ? '-' : ''}${formatCurrency(Math.abs(t.amount))} - ${t.category || '-'}</div>
      <div class="tx-desc">Descrição: ${t.description || '-'}</div>
      <div class="tx-date">Dia ${hoje(t.date)}</div>
    `;
    container.appendChild(node);
  }
}

// vai atualizar a lista de receitas
function renderizarReceitaMini() {
  const ul = document.getElementById('receita-historico');
  if (!ul) return;
  ul.innerHTML = '';
  const incomes = transacoes.filter(t => t.amount > 0).slice(-5).reverse();
    if (!incomes.length) {
        ul.innerHTML = '<li>...</li>';
        return;
  }
  incomes.forEach(i => {
    const li = document.createElement('li');
     li.textContent = `${formatCurrency(i.amount)} - ${hoje(i.date)}`;
        ul.appendChild(li);
  });
}


// a função para adcionar novas transações na lista
function adicionarTransacao(amount, category = '', description = '') {
  const tx = { id: Date.now(), amount: Number(amount), category, description, date: new Date().toISOString() };
  transacoes.push(tx);
  saldo += Number(amount);
  salvarEstado();
  renderizarSaldo();
  renderizarTransacoes();
  renderizarReceitaMini();
}


// Organizar todas as informações e mostrar ao usuario
document.addEventListener('DOMContentLoaded', () => {
  carregarEstado();
  renderizarUsuario();
  renderizarSaldo();
  renderizarTransacoes();
  renderizarReceitaMini();

  const inReceita = document.getElementById('input-receita');
  const btnReceita = document.getElementById('add-receita');
  const inDespesa = document.getElementById('input-despesa');
  const btnDespesa = document.getElementById('add-despesa');
  const selCategoriaReceita = document.getElementById('categoria-receita');
  const selCategoriaDespesa = document.getElementById('categoria-despesa');
  const inDescricaoReceita = document.getElementById('descricao-receita');
  const inDescricaoDespesa = document.getElementById('descricao-despesa');

  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const filterCategoria = document.getElementById('filter-categoria');

  if (btnReceita && inReceita) {
    btnReceita.addEventListener('click', () => {
      const v = parsearMoeda(inReceita.value || inReceita.placeholder || '');
      if (!isFinite(v) || v <= 0) return alert('Informe um valor válido para a receita.');
      const cat = selCategoriaReceita?.value || 'Receita';
      const desc = inDescricaoReceita?.value || '';
      adicionarTransacao(v, cat, desc);
      inReceita.value = '';
      if (inDescricaoReceita) inDescricaoReceita.value = '';
    });
  }

  if (btnDespesa && inDespesa) {
    btnDespesa.addEventListener('click', () => {
      const v = parsearMoeda(inDespesa.value || inDespesa.placeholder || '');
      if (!isFinite(v) || v <= 0) return alert('Informe um valor válido para a despesa.');
      const cat = selCategoriaDespesa?.value || 'Despesa';
      const desc = inDescricaoDespesa?.value || '';
      adicionarTransacao(-Math.abs(v), cat, desc);
      inDespesa.value = '';
      if (inDescricaoDespesa) inDescricaoDespesa.value = '';
    });
  }

  // Filtragem: atualiza variáveis
  function applyFilter(type, categoria){
    if (type) currentFilterType = type;
    if (categoria) currentFilterCategoria = categoria;
    // atualizar estado ativo dos botões
    filterButtons.forEach(b => b.classList.toggle('active', b.dataset.filterType === currentFilterType));
    renderizarTransacoes();
  }

  // filtrar as despesas e receitas
  filterButtons.forEach(b => b.addEventListener('click', () => applyFilter(b.dataset.filterType)));
  if (filterCategoria) filterCategoria.addEventListener('change', e => applyFilter(null, e.target.value));


  const despesa_cat = { comida: 'Comida', transporte: 'Transporte', moradia: 'Moradia', lazer: 'Lazer', vestis: 'Vestuário', outros: 'Outros' };
  const receita_cat = { salario: 'Salário', bonus: 'Bônus', freelance: 'Freelance', vendas: 'Vendas', investimento: 'Investimento'};

  // Função para atualizar as opções do select baseado no filtro ativo
  function atualizarOpcoesCategoria(tipoFiltro) {
    if (!filterCategoria) return;

    // Decidir qual lista de categorias usar
    let categoriasMapa;
    if (tipoFiltro === 'expense') {
      categoriasMapa = despesa_cat;
    } else if (tipoFiltro === 'income') {
      categoriasMapa = receita_cat;
    } else {
      // 'todos' - mostrar todas as categorias
      categoriasMapa = { ...despesa_cat, ...receita_cat };
    }

    // Limpar o select
    filterCategoria.innerHTML = '';

    // Adicionar opção "Todas categorias"
    const optionTodas = document.createElement('option');
    optionTodas.value = 'todo';
    optionTodas.textContent = 'Todas categorias';
    filterCategoria.appendChild(optionTodas);

    // Adicionar as opções baseado no filtro
    for (const [chave, label] of Object.entries(categoriasMapa)) {
      const option = document.createElement('option');
      option.value = chave;
      option.textContent = label;
      filterCategoria.appendChild(option);
    }

    // Resetar o valor para "Todas categorias"
    filterCategoria.value = 'todo';
    currentFilterCategoria = 'todo';
  }

  // Filtragem: atualiza variáveis
  function applyFilter(type, categoria){
    if (type) {
      currentFilterType = type;
      atualizarOpcoesCategoria(type);
    }
    if (categoria) currentFilterCategoria = categoria;
    filterButtons.forEach(b => b.classList.toggle('active', b.dataset.filterType === currentFilterType));
    renderizarTransacoes();
  }

  // filtrar as despesas e receitas
  filterButtons.forEach(b => b.addEventListener('click', () => applyFilter(b.dataset.filterType)));
  if (filterCategoria) filterCategoria.addEventListener('change', e => applyFilter(null, e.target.value));

  atualizarOpcoesCategoria('todo');
});