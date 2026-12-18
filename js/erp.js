/* Nexus ERP — painel do gestor */
const S = NexusStore;
const esc = S.esc;
let db = S.get();
let current = 'dashboard';
let query = '';
let osFilter = 'todas';

const view = document.getElementById('view');
const titleEl = document.getElementById('viewTitle');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modalBody');
const modalTitle = document.getElementById('modalTitle');
let onSave = null;

const STATUS = {
  aberta: { label: 'Aberta', cls: 'st-open' },
  execucao: { label: 'Em execução', cls: 'st-run' },
  concluida: { label: 'Concluída', cls: 'st-done' },
  cancelada: { label: 'Cancelada', cls: 'st-cancel' },
};
const TITLES = { dashboard: 'Dashboard', ordens: 'Ordens de serviço', clientes: 'Clientes', servicos: 'Serviços', estoque: 'Estoque', financeiro: 'Financeiro' };

const fmtDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const match = (...fields) => !query || fields.some((f) => String(f).toLowerCase().includes(query));
const svcName = (id) => S.servico(id)?.nome || '—';
const pill = (st) => `<span class="pill ${STATUS[st].cls}">${STATUS[st].label}</span>`;

const toast = (t) => {
  const el = document.getElementById('toast');
  el.textContent = t;
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 2600);
};

/* ---------- Métricas ---------- */
function metrics() {
  const done = db.ordens.filter((o) => o.status === 'concluida');
  const receita = done.reduce((a, o) => a + o.valor, 0);
  const despesas = db.despesas.reduce((a, d) => a + d.valor, 0);
  return {
    receita,
    despesas,
    lucro: receita - despesas,
    abertas: db.ordens.filter((o) => o.status === 'aberta' || o.status === 'execucao').length,
    ticket: done.length ? receita / done.length : 0,
    baixo: db.estoque.filter((p) => p.qtd <= p.min),
  };
}

function updateBadges() {
  const m = metrics();
  document.getElementById('badgeOpen').textContent = m.abertas;
  const low = document.getElementById('badgeLow');
  low.textContent = m.baixo.length;
  low.hidden = !m.baixo.length;
}

/* ---------- Views ---------- */
const views = {
  dashboard() {
    const m = metrics();
    // receita dos últimos 7 dias
    const days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const iso = d.toISOString().slice(0, 10);
      const total = db.ordens.filter((o) => o.data === iso && o.status === 'concluida').reduce((a, o) => a + o.valor, 0);
      return { label: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), total };
    });
    const max = Math.max(...days.map((d) => d.total), 1);

    const bySvc = {};
    db.ordens.filter((o) => o.status !== 'cancelada').forEach((o) => { bySvc[o.servico] = (bySvc[o.servico] || 0) + 1; });
    const top = Object.entries(bySvc).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const topMax = top[0]?.[1] || 1;

    return `
      <div class="kpis">
        <div class="kpi"><span><i class="ri-money-dollar-circle-line"></i> Receita</span><b>${S.brl(m.receita)}</b><small>OS concluídas</small></div>
        <div class="kpi"><span><i class="ri-line-chart-line"></i> Lucro</span><b class="${m.lucro >= 0 ? 'pos' : 'neg'}">${S.brl(m.lucro)}</b><small>receita − despesas</small></div>
        <div class="kpi"><span><i class="ri-file-list-3-line"></i> OS em andamento</span><b>${m.abertas}</b><small>abertas + em execução</small></div>
        <div class="kpi"><span><i class="ri-price-tag-3-line"></i> Ticket médio</span><b>${S.brl(m.ticket)}</b><small>por OS concluída</small></div>
      </div>
      <div class="grid-2">
        <div class="panel">
          <h3>Receita — últimos 7 dias</h3>
          <div class="bars">
            ${days.map((d) => `<div class="bar"><span style="height:${(d.total / max) * 100}%" title="${S.brl(d.total)}"></span><small>${d.label}</small></div>`).join('')}
          </div>
        </div>
        <div class="panel">
          <h3>Serviços mais vendidos</h3>
          <ul class="rank">
            ${top.map(([id, n]) => `<li><span>${esc(svcName(id))}</span><div class="meter"><i style="width:${(n / topMax) * 100}%"></i></div><b>${n}</b></li>`).join('')}
          </ul>
        </div>
      </div>
      <div class="grid-2">
        <div class="panel">
          <h3>Últimas ordens</h3>
          ${osTable(db.ordens.slice(0, 5), false)}
        </div>
        <div class="panel">
          <h3>Alertas de estoque</h3>
          ${m.baixo.length ? `<ul class="alerts">${m.baixo.map((p) => `<li><i class="ri-error-warning-line"></i><span>${esc(p.item)}</span><b>${p.qtd} un. (mín. ${p.min})</b></li>`).join('')}</ul>` : '<p class="empty">Nenhum item abaixo do mínimo.</p>'}
        </div>
      </div>`;
  },

  ordens() {
    const list = db.ordens.filter((o) => (osFilter === 'todas' || o.status === osFilter) && match(o.id, o.cliente, svcName(o.servico), o.obs));
    const tabs = ['todas', ...Object.keys(STATUS)]
      .map((k) => `<button class="tab ${osFilter === k ? 'active' : ''}" data-filter="${k}">${k === 'todas' ? 'Todas' : STATUS[k].label}</button>`).join('');
    return `<div class="tabs">${tabs}</div><div class="panel">${osTable(list, true)}</div>`;
  },

  clientes() {
    const list = db.clientes.filter((c) => match(c.nome, c.tel, c.email));
    return `<div class="panel"><table><thead><tr><th>Cliente</th><th>Tipo</th><th>Contato</th><th>OS</th><th>Total gasto</th></tr></thead><tbody>
      ${list.map((c) => {
        const os = db.ordens.filter((o) => o.cliente === c.nome);
        const total = os.filter((o) => o.status === 'concluida').reduce((a, o) => a + o.valor, 0);
        return `<tr><td><b>${esc(c.nome)}</b></td><td><span class="pill">${c.tipo}</span></td><td>${esc(c.tel)}<br><small>${esc(c.email)}</small></td><td>${os.length}</td><td>${S.brl(total)}</td></tr>`;
      }).join('') || '<tr><td colspan="5" class="empty">Nenhum cliente encontrado.</td></tr>'}
    </tbody></table></div>`;
  },

  servicos() {
    const list = db.servicos.filter((s) => match(s.nome, s.cat));
    return `<div class="panel"><table><thead><tr><th>Serviço</th><th>Categoria</th><th>Prazo</th><th>Preço</th><th></th></tr></thead><tbody>
      ${list.map((s) => `<tr><td><i class="${esc(s.icon)} row-ico"></i> <b>${esc(s.nome)}</b></td><td><span class="pill">${s.cat}</span></td><td>${esc(s.prazo)}</td><td>${S.brl(s.preco)}</td>
        <td class="right"><button class="icon-btn" data-edit-svc="${s.id}" aria-label="Editar preço"><i class="ri-edit-line"></i></button></td></tr>`).join('')}
    </tbody></table><p class="hint">Alterações de preço aparecem na hora no site da loja.</p></div>`;
  },

  estoque() {
    const list = db.estoque.filter((p) => match(p.item));
    return `<div class="panel"><table><thead><tr><th>Item</th><th>Quantidade</th><th>Mínimo</th><th>Custo unit.</th><th>Valor em estoque</th><th></th></tr></thead><tbody>
      ${list.map((p) => `<tr class="${p.qtd <= p.min ? 'row-low' : ''}"><td><b>${esc(p.item)}</b></td>
        <td><div class="qty"><button data-qty="${p.id}" data-d="-1" aria-label="Diminuir">−</button><span>${p.qtd}</span><button data-qty="${p.id}" data-d="1" aria-label="Aumentar">+</button></div></td>
        <td>${p.min}</td><td>${S.brl(p.custo)}</td><td>${S.brl(p.qtd * p.custo)}</td>
        <td>${p.qtd <= p.min ? '<span class="pill st-cancel">Repor</span>' : '<span class="pill st-done">OK</span>'}</td></tr>`).join('')}
    </tbody></table></div>`;
  },

  financeiro() {
    const m = metrics();
    const entradas = db.ordens.filter((o) => o.status === 'concluida').map((o) => ({ data: o.data, desc: `OS #${o.id} — ${o.cliente}`, valor: o.valor }));
    const saidas = db.despesas.map((d) => ({ data: d.data, desc: d.desc, valor: -d.valor }));
    const mov = [...entradas, ...saidas].filter((x) => match(x.desc)).sort((a, b) => b.data.localeCompare(a.data));
    return `
      <div class="kpis kpis-3">
        <div class="kpi"><span>Entradas</span><b class="pos">${S.brl(m.receita)}</b></div>
        <div class="kpi"><span>Saídas</span><b class="neg">${S.brl(m.despesas)}</b></div>
        <div class="kpi"><span>Saldo</span><b class="${m.lucro >= 0 ? 'pos' : 'neg'}">${S.brl(m.lucro)}</b></div>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Fluxo de caixa</h3><button class="btn btn-soft" id="addExpense"><i class="ri-subtract-line"></i> Lançar despesa</button></div>
        <table><thead><tr><th>Data</th><th>Descrição</th><th class="right">Valor</th></tr></thead><tbody>
          ${mov.map((x) => `<tr><td class="nw">${fmtDate(x.data)}</td><td>${esc(x.desc)}</td><td class="right nw ${x.valor >= 0 ? 'pos' : 'neg'}">${S.brl(x.valor)}</td></tr>`).join('')}
        </tbody></table>
      </div>`;
  },
};

function osTable(list, actions) {
  if (!list.length) return '<p class="empty">Nenhuma ordem encontrada.</p>';
  return `<table><thead><tr><th>OS</th><th>Cliente</th><th>Serviço</th><th>Data</th><th>Valor</th><th>Status</th></tr></thead><tbody>
    ${list.map((o) => `<tr>
      <td><b>#${o.id}</b>${o.origem === 'site' ? ' <span class="tag-site" title="Pedido feito pelo site">site</span>' : ''}</td>
      <td>${esc(o.cliente)}${o.obs ? `<br><small>${esc(o.obs)}</small>` : ''}</td>
      <td>${esc(svcName(o.servico))}</td><td class="nw">${fmtDate(o.data)}</td><td class="nw">${S.brl(o.valor)}</td>
      <td>${actions ? `<select class="status-select ${STATUS[o.status].cls}" data-os="${o.id}" aria-label="Status da OS ${o.id}">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${v.label}</option>`).join('')}</select>` : pill(o.status)}</td>
    </tr>`).join('')}
  </tbody></table>`;
}

function render() {
  db = S.get();
  titleEl.textContent = TITLES[current];
  view.innerHTML = views[current]();
  updateBadges();
}

function go(name) {
  current = name;
  document.querySelectorAll('.side-nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === name));
  document.getElementById('side').classList.remove('open');
  render();
}

/* ---------- Modal ---------- */
function openModal(title, html, save) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  onSave = save;
  modal.showModal();
  modalBody.querySelector('input, select')?.focus();
}
modal.addEventListener('close', () => {
  if (modal.returnValue === 'ok' && onSave) {
    const data = Object.fromEntries(new FormData(document.getElementById('modalForm')));
    onSave(data);
    S.save();
    render();
  }
  onSave = null;
});

function newOS() {
  openModal('Nova ordem de serviço', `
    <label>Cliente<input name="cliente" list="clientList" required placeholder="Nome do cliente"></label>
    <datalist id="clientList">${db.clientes.map((c) => `<option value="${esc(c.nome)}">`).join('')}</datalist>
    <label>Serviço<select name="servico" required>${db.servicos.map((s) => `<option value="${s.id}">${esc(s.nome)} — ${S.brl(s.preco)}</option>`).join('')}</select></label>
    <label>Observações<input name="obs" placeholder="Opcional"></label>`,
  (d) => {
    const nome = d.cliente.trim();
    if (!db.clientes.some((c) => c.nome === nome)) db.clientes.push({ id: `C${String(db.clientes.length + 1).padStart(3, '0')}`, nome, tel: '', email: '', tipo: 'PF' });
    const id = S.nextOS();
    db.ordens.unshift({ id, cliente: nome, servico: d.servico, valor: S.servico(d.servico).preco, status: 'aberta', data: S.today(), origem: 'balcao', obs: d.obs.trim() });
    toast(`OS #${id} criada`);
  });
}

/* ---------- Eventos ---------- */
document.querySelector('.side-nav').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-view]');
  if (b) go(b.dataset.view);
});
document.getElementById('sideToggle').addEventListener('click', () => document.getElementById('side').classList.toggle('open'));
document.getElementById('newBtn').addEventListener('click', newOS);
document.getElementById('search').addEventListener('input', (e) => {
  query = e.target.value.trim().toLowerCase();
  if (current === 'dashboard' && query) go('ordens'); else render();
});
document.getElementById('resetBtn').addEventListener('click', () => {
  if (!confirm('Restaurar os dados de demonstração? As alterações feitas serão perdidas.')) return;
  S.reset();
  render();
  toast('Dados de demonstração restaurados');
});

view.addEventListener('click', (e) => {
  const tab = e.target.closest('[data-filter]');
  if (tab) { osFilter = tab.dataset.filter; render(); return; }

  const q = e.target.closest('[data-qty]');
  if (q) {
    const p = db.estoque.find((x) => x.id === q.dataset.qty);
    p.qtd = Math.max(0, p.qtd + Number(q.dataset.d));
    S.save();
    render();
    return;
  }

  const ed = e.target.closest('[data-edit-svc]');
  if (ed) {
    const s = S.servico(ed.dataset.editSvc);
    openModal(`Editar: ${s.nome}`, `<label>Preço (R$)<input name="preco" type="number" min="0" step="0.01" required value="${s.preco}"></label>`,
      (d) => { s.preco = Number(d.preco); toast('Preço atualizado'); });
    return;
  }

  if (e.target.closest('#addExpense')) {
    openModal('Lançar despesa', `
      <label>Descrição<input name="desc" required placeholder="Ex.: compra de peças"></label>
      <label>Valor (R$)<input name="valor" type="number" min="0.01" step="0.01" required></label>`,
    (d) => { db.despesas.push({ id: `D${Date.now()}`, desc: d.desc.trim(), valor: Number(d.valor), data: S.today() }); toast('Despesa lançada'); });
  }
});

view.addEventListener('change', (e) => {
  const sel = e.target.closest('[data-os]');
  if (!sel) return;
  const o = db.ordens.find((x) => x.id === Number(sel.dataset.os));
  o.status = sel.value;
  S.save();
  render();
  toast(`OS #${o.id}: ${STATUS[o.status].label}`);
});

/* dados mudaram em outra aba (ex.: pedido feito no site) */
window.addEventListener('storage', () => { location.reload(); });

document.getElementById('today').textContent = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
render();
