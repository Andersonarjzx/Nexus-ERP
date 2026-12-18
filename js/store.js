/* Nexus — camada de dados compartilhada entre o site e o ERP (localStorage). */
const NexusStore = (() => {
  const KEY = 'nexus-db-v1';

  const seed = () => ({
    servicos: [
      { id: 'S01', nome: 'Formatação + backup', cat: 'tecnologia', preco: 149.9, prazo: '1 dia', icon: 'ri-computer-line', desc: 'Sistema limpo, drivers atualizados e seus arquivos preservados.' },
      { id: 'S02', nome: 'Troca de tela de celular', cat: 'tecnologia', preco: 289, prazo: '2 horas', icon: 'ri-smartphone-line', desc: 'Peças de qualidade com teste completo de toque e imagem.' },
      { id: 'S03', nome: 'Instalação de rede Wi-Fi', cat: 'empresa', preco: 450, prazo: '1 dia', icon: 'ri-wifi-line', desc: 'Cobertura total, roteadores mesh e cabeamento organizado.' },
      { id: 'S04', nome: 'Limpeza de ar-condicionado', cat: 'casa', preco: 180, prazo: '3 horas', icon: 'ri-temp-cold-line', desc: 'Higienização completa, dreno e verificação de gás.' },
      { id: 'S05', nome: 'Instalação elétrica', cat: 'casa', preco: 220, prazo: '1 dia', icon: 'ri-flashlight-line', desc: 'Tomadas, disjuntores e iluminação dentro da norma.' },
      { id: 'S06', nome: 'Câmeras de segurança', cat: 'empresa', preco: 890, prazo: '2 dias', icon: 'ri-camera-lens-line', desc: 'Kit com DVR, acesso pelo celular e configuração remota.' },
      { id: 'S07', nome: 'Upgrade SSD + memória', cat: 'tecnologia', preco: 120, prazo: '3 horas', icon: 'ri-cpu-line', desc: 'Seu computador até 5x mais rápido sem trocar de máquina.' },
      { id: 'S08', nome: 'Montagem de móveis', cat: 'casa', preco: 160, prazo: '4 horas', icon: 'ri-hammer-line', desc: 'Montagem cuidadosa, nivelamento e fixação na parede.' },
    ],
    clientes: [
      { id: 'C001', nome: 'Marina Souza', tel: '(86) 99812-3344', email: 'marina@email.com', tipo: 'PF' },
      { id: 'C002', nome: 'Contábil Ribeiro LTDA', tel: '(86) 3222-1090', email: 'contato@ribeiro.com', tipo: 'PJ' },
      { id: 'C003', nome: 'Paula Rocha', tel: '(86) 99901-2211', email: 'paula@email.com', tipo: 'PF' },
      { id: 'C004', nome: 'Clínica Vida Plena', tel: '(86) 3301-7788', email: 'adm@vidaplena.com', tipo: 'PJ' },
      { id: 'C005', nome: 'João Pedro Lima', tel: '(86) 98877-6655', email: 'jp@email.com', tipo: 'PF' },
    ],
    ordens: [
      { id: 1042, cliente: 'Marina Souza', servico: 'S01', valor: 149.9, status: 'execucao', data: daysAgo(0), origem: 'site', obs: 'Notebook Dell lento' },
      { id: 1041, cliente: 'Contábil Ribeiro LTDA', servico: 'S03', valor: 450, status: 'concluida', data: daysAgo(1), origem: 'balcao', obs: '' },
      { id: 1040, cliente: 'Clínica Vida Plena', servico: 'S06', valor: 890, status: 'concluida', data: daysAgo(2), origem: 'telefone', obs: '4 câmeras' },
      { id: 1039, cliente: 'Paula Rocha', servico: 'S04', valor: 180, status: 'concluida', data: daysAgo(3), origem: 'site', obs: '' },
      { id: 1038, cliente: 'João Pedro Lima', servico: 'S02', valor: 289, status: 'aberta', data: daysAgo(3), origem: 'site', obs: 'iPhone 12' },
      { id: 1037, cliente: 'Clínica Vida Plena', servico: 'S07', valor: 240, status: 'concluida', data: daysAgo(5), origem: 'balcao', obs: '2 máquinas' },
      { id: 1036, cliente: 'Marina Souza', servico: 'S05', valor: 220, status: 'cancelada', data: daysAgo(5), origem: 'telefone', obs: '' },
      { id: 1035, cliente: 'Contábil Ribeiro LTDA', servico: 'S01', valor: 449.7, status: 'concluida', data: daysAgo(5), origem: 'balcao', obs: '3 PCs' },
      { id: 1034, cliente: 'Contábil Ribeiro LTDA', servico: 'S06', valor: 1780, status: 'concluida', data: daysAgo(6), origem: 'balcao', obs: '8 câmeras' },
      { id: 1033, cliente: 'Paula Rocha', servico: 'S03', valor: 450, status: 'concluida', data: daysAgo(9), origem: 'site', obs: '' },
    ],
    estoque: [
      { id: 'P01', item: 'SSD 480GB', qtd: 14, min: 5, custo: 189 },
      { id: 'P02', item: 'Memória DDR4 8GB', qtd: 3, min: 6, custo: 129 },
      { id: 'P03', item: 'Tela iPhone 12', qtd: 2, min: 2, custo: 210 },
      { id: 'P04', item: 'Roteador mesh', qtd: 9, min: 3, custo: 310 },
      { id: 'P05', item: 'Cabo de rede Cat6 (m)', qtd: 180, min: 50, custo: 2.4 },
      { id: 'P06', item: 'Câmera Full HD', qtd: 4, min: 8, custo: 145 },
    ],
    despesas: [
      { id: 'D01', desc: 'Aluguel da loja', valor: 1800, data: daysAgo(4) },
      { id: 'D02', desc: 'Compra de SSDs', valor: 945, data: daysAgo(7) },
      { id: 'D03', desc: 'Combustível', valor: 260, data: daysAgo(2) },
    ],
    seq: 1043,
  });

  function daysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return d.toISOString().slice(0, 10);
  }

  const load = () => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* dados corrompidos: recria */ }
    const db = seed();
    localStorage.setItem(KEY, JSON.stringify(db));
    return db;
  };

  let db = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(db));

  return {
    get: () => db,
    save,
    reset() { db = seed(); save(); },
    nextOS() { const n = db.seq++; save(); return n; },
    servico: (id) => db.servicos.find((s) => s.id === id),
    brl: (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
    today: () => daysAgo(0),
    esc: (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  };
})();
