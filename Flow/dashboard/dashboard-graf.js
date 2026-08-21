//grafico em pizza babyyyyyy


(function () {
    const categoriaLabels = { comida: 'Comida', transporte: 'Transporte', moradia: 'Moradia', lazer: 'Lazer', vestis: 'Vestuário', outros: 'Outros' };
    const categorias = Object.keys(categoriaLabels);
    const RESTO = 'Outros';
    const graf_CDN = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
    const Graf_ID = 'chart-root';
    const STORAGE_KEY = 'flow-transacoes';

    function formatCurrency(v) {
        return Number(v).toLocaleString('pt-BR', {
            style: 'currency', currency: 'BRL'
        });
    }

    function getSaldo() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch (e) {
            console.error('Erro lendo transações do storage', e);
            return [];
        }
    }

//todo calculo para fazer o grafico expressar porcentagem e o calculo para funcionar em si
    function calcular() {
        const tx = getSaldo();
            const gasto = tx.filter(t => Number(t.amount) < 0);
            const soma = new Map(categorias.map(c => [c, 0]));
                let outros = 0;
                let total = 0;

                for (const t of gasto) {
                    const amt = Math.abs(Number(t.amount) || 0);
                    total += amt;
                    // normaliza categoria (aceita tanto 'comida' quanto 'Comida')
                    const catRaw = (t.category || '').toString();
                    const cat = catRaw.toLowerCase();
                    if (categorias.includes(cat)) {
                        soma.set(cat, soma.get(cat) + amt);
                    } else {
                        outros += amt;
                    }
                }

                // nomes legíveis (mapear chaves para labels)
                const nome = categorias.map(k => categoriaLabels[k] || k);
                const valores = categorias.map(c => soma.get(c) || 0);

                    if (outros > 0) {
                        nome.push(RESTO);
                        valores.push(outros);
                    }

                    const porcentagem = valores.map(v => (total > 0 ? (v / total) * 100 : 0));

                    return { nome, valores, porcentagem, total };
    }

//Responsavel pela criação e verificação do graf se ele existe ou não e se ele deve ser criado ou não
    function criarGraf(root) {
        root.innerHTML = '';
        const canvas = document.createElement('canvas');
        canvas.id = 'graf-canvas';
        canvas.style.maxWidth = '100%';
        root.appendChild(canvas);
        return root;
    }
// ve se o grafico ja existe ou precisa criar um novo
    function garantirGraf() {
        const root = document.getElementById(Graf_ID);
        if (!root) return null;
        if (!root.querySelector('canvas')) criarGraf(root);
        return root;
    }

//carrega a grafico
    function carregarGraf(lg) {
        if (window.Chart) return lg();
        const existe = document.querySelector(`script[src="${graf_CDN}"]`);
        if (existe) {
            existe.addEventListener('load', lg);
            return;
        }

        const s = document.createElement('script');
        s.src = graf_CDN;
        s.onload = lg;
        s.onerror = () => console.error('Falha ao carregar Chart.js');
        document.head.appendChild(s);
    }

        let graf_n = null;
        let sair = '';

        // atualiza o grafico conforme os dados inseridos 
        function atualizarGrafico() {
            const root = garantirGraf();
            if (!root) return;
            const { nome, valores, total } = calcular();
                const sig = nome.join('|') + '::' + valores.join('.');
                if (sig === sair) return;
                sair = sig;

                const canvas = root.querySelector('canvas');
                const gtx = canvas.getContext('2d');

                const graf_cor = [
                        '#FF7A7A', // Comida
                        '#FFD26B', // Transporte
                        '#8BD3B7', // Moradia
                        '#6EA8FE', // Lazer
                        '#FFA500', // Vestuário
                        '#C6C6C6', // Outros
                ];

                const cor_usada = graf_cor.slice(0, nome.length);

                if (graf_n) {
                    graf_n.data.labels = nome;
                    graf_n.data.datasets[0].data = valores;
                    graf_n.data.datasets[0].backgroundColor = cor_usada;
                    graf_n.update();
                    return;
                }

                graf_n = new Chart(gtx, {
                        type: 'pie',
                        data: {
                                labels: nome,
                                datasets: [{
                                        data: valores,
                                        backgroundColor: cor_usada,
                                        borderColor: '#fff',
                                        borderWidth: 2
                                }]
                        },
                        options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                plugins: {
                                        tooltip: {
                                                callbacks: {
                                                        label: (ctx) => {
                                                                const v = ctx.raw || 0;
                                                                const pct = total > 0 ? (v / total) * 100 : 0;
                                                                return `${ctx.label}: ${formatCurrency(v)} (${pct.toFixed(1)}%)`;
                                                        }
                                                }
                                        },
                                        legend: {
                                                position: 'bottom',
                                                labels: {
                                                        boxWidth: 12,
                                                        padding: 12
                                                }
                                        }
                                }
                        }
                });

                canvas.style.minHeight = '180px';
                canvas.style.display = 'block';
        }

        // que função linda, vai atualizar o grafico a cada 1 segundo
    function iniciar() {
        const graf = garantirGraf();
        if (!graf) return;
        carregarGraf(() => {
            atualizarGrafico();
            setInterval(atualizarGrafico, 1000);
        });
    }

    // inicia quando o documento estiber proto
    if (document.readyState === "completo" || document.readyState === 'interativo') {
        iniciar();
    } else {
        document.addEventListener('DOMContentLoaded', iniciar);
    }
})();
 
function agregarPorDia(transacoes, tipoFilter, categoriaFilter) {
  const map = new Map();
  for (const t of transacoes) {
    const isExpense = Number(t.amount) < 0;
    if (tipoFilter === 'income' && isExpense) continue;
    if (tipoFilter === 'expense' && !isExpense) continue;
    if (categoriaFilter && categoriaFilter !== 'all' && (t.category || '') !== categoriaFilter) continue;
    const d = new Date(t.date);
    const key = d.toISOString().slice(0,10); // yyyy-mm-dd
    map.set(key, (map.get(key) || 0) + Math.abs(Number(t.amount)));
  }
  // sort keys and return arrays
  const labels = Array.from(map.keys()).sort();
  const values = labels.map(l => map.get(l));
  return { labels, values };
}

const modalCanvas = document.getElementById('modal-chart');
let modalChart = null;
if (modalCanvas && typeof Chart !== 'undefined') {
    const ctx = modalCanvas.getContext('2d');
    modalChart = new Chart(ctx, {
  type: 'line',
  data: { labels: [], datasets: [{ label: 'Gastos', data: [], fill:false, borderColor:'#e33a3a', tension:0.3 }]},
  options: { responsive:true, plugins:{legend:{display:false}}}
    });
}

function updateChart(labels, values, color='#e33a3a') {
    if (!modalChart) return;
    modalChart.data.labels = labels;
    modalChart.data.datasets[0].data = values;
    modalChart.data.datasets[0].borderColor = color;
    modalChart.update();
}