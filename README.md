# Nexus — Site de loja de serviços + ERP

Projeto completo em **HTML, CSS e JavaScript puro** com duas partes que conversam entre si:

- **Site da loja** (`/`) — catálogo de serviços com filtros, processo de atendimento, depoimentos e formulário de orçamento.
- **Nexus ERP** (`/erp`) — painel do gestor com dashboard, ordens de serviço, clientes, serviços, estoque e financeiro.

Todo pedido feito no site vira automaticamente uma **ordem de serviço** no ERP, e mudanças de preço no ERP aparecem na hora no site.

## Funcionalidades

**Site**
- Catálogo filtrável por categoria (Tecnologia, Casa, Empresa)
- Botão "Contratar" que já preenche o orçamento
- Formulário com validação que abre uma OS no ERP
- Layout responsivo, menu mobile e contadores animados

**ERP**
- Dashboard com KPIs (receita, lucro, OS em andamento, ticket médio), gráfico de receita dos últimos 7 dias e ranking de serviços
- Ordens de serviço com filtro por status e troca de status direto na tabela
- Cadastro de clientes com histórico e total gasto
- Edição de preços do catálogo
- Controle de estoque com alerta de itens abaixo do mínimo
- Fluxo de caixa com lançamento de despesas
- Busca global e botão para restaurar os dados de demonstração

## Tecnologias

HTML5 semântico · CSS3 (Grid, Flexbox, variáveis) · JavaScript ES6+ · `localStorage` como banco de dados local · `<dialog>` nativo · Remix Icon

## Demo

- Site: https://andersonarjzx.github.io/Nexus-ERP/
- ERP: https://andersonarjzx.github.io/Nexus-ERP/erp/

## Como executar

Abra `index.html` no navegador (não precisa de build nem servidor).

```
nexus/
├── index.html      # site da loja
├── erp/index.html  # painel ERP
├── css/            # site.css e erp.css
└── js/             # store.js (dados), site.js, erp.js
```

---

Desenvolvido por [Anderson Costa](https://github.com/Andersonarjzx).
