const db = NexusStore.get();
const grid = document.getElementById('services');
const select = document.getElementById('serviceSelect');
const esc = NexusStore.esc;

/* Catálogo */
const renderServices = (cat = 'todos') => {
  grid.innerHTML = db.servicos
    .filter((s) => cat === 'todos' || s.cat === cat)
    .map((s) => `
      <article class="service">
        <span class="service-icon"><i class="${esc(s.icon)}"></i></span>
        <h3>${esc(s.nome)}</h3>
        <p>${esc(s.desc)}</p>
        <div class="service-foot">
          <span><small>a partir de</small><b>${NexusStore.brl(s.preco)}</b></span>
          <button class="btn btn-ghost" data-pick="${s.id}">Contratar</button>
        </div>
        <span class="service-time"><i class="ri-time-line"></i> ${esc(s.prazo)}</span>
      </article>`)
    .join('');
};
renderServices();

select.innerHTML = '<option value="">Selecione um serviço</option>' +
  db.servicos.map((s) => `<option value="${s.id}">${esc(s.nome)} — ${NexusStore.brl(s.preco)}</option>`).join('');

document.getElementById('filters').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  document.querySelectorAll('#filters .chip').forEach((c) => c.classList.toggle('active', c === btn));
  renderServices(btn.dataset.cat);
});

grid.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-pick]');
  if (!btn) return;
  select.value = btn.dataset.pick;
  document.getElementById('orcamento').scrollIntoView({ behavior: 'smooth' });
  setTimeout(() => document.querySelector('#quoteForm input[name="nome"]').focus({ preventScroll: true }), 500);
});

/* Orçamento → vira ordem de serviço no ERP */
const form = document.getElementById('quoteForm');
const msg = document.getElementById('formMsg');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const missing = ['nome', 'telefone', 'servico'].filter((k) => !String(data[k] || '').trim());
  form.querySelectorAll('input, select').forEach((el) => el.classList.toggle('invalid', missing.includes(el.name)));
  if (missing.length) {
    msg.className = 'form-msg err';
    msg.textContent = 'Preencha nome, telefone e escolha um serviço.';
    return;
  }
  const s = NexusStore.servico(data.servico);
  const nome = data.nome.trim();
  if (!db.clientes.some((c) => c.nome.toLowerCase() === nome.toLowerCase())) {
    db.clientes.push({ id: `C${String(db.clientes.length + 1).padStart(3, '0')}`, nome, tel: data.telefone.trim(), email: '', tipo: 'PF' });
  }
  const os = NexusStore.nextOS();
  db.ordens.unshift({ id: os, cliente: nome, servico: s.id, valor: s.preco, status: 'aberta', data: NexusStore.today(), origem: 'site', obs: data.detalhes.trim() });
  NexusStore.save();
  form.reset();
  msg.className = 'form-msg ok';
  msg.innerHTML = `Pedido recebido! Ordem de serviço <b>#${os}</b> aberta. <a href="erp/">Ver no ERP →</a>`;
});

/* Contadores do hero */
const counters = document.querySelectorAll('[data-count]');
const io = new IntersectionObserver((entries) => {
  entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    io.unobserve(target);
    const end = Number(target.dataset.count);
    const suffix = target.dataset.suffix || '';
    const start = performance.now();
    const step = (t) => {
      const p = Math.min((t - start) / 1200, 1);
      target.textContent = Math.round(end * (1 - (1 - p) ** 3)).toLocaleString('pt-BR') + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
});
counters.forEach((c) => io.observe(c));

/* Menu mobile */
const toggle = document.getElementById('menuToggle');
const menu = document.getElementById('menu');
toggle.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  toggle.setAttribute('aria-expanded', String(open));
});
menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => menu.classList.remove('open')));
