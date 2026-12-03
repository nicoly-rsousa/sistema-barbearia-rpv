# Sistema de Barbearia

Sistema para a recepção de duas barbearias. A atendente escolhe a empresa atual, consulta clientes, profissionais e serviços, marca horários e encerra os atendimentos pelo dashboard.

## Requisitos

- Node.js 20 ou superior
- pnpm
- MySQL 8

## Configuração local

1. Crie um banco MySQL vazio, por exemplo o banco chamado barbearia.
2. Copie .env.example para .env e ajuste DATABASE_URL.
   `FRONTEND_URL` define as origens autorizadas pelo CORS. Para desenvolvimento, use `http://localhost:5173`.
3. Instale as dependências e gere o cliente Prisma:

~~~bash
pnpm install
pnpm prisma generate
pnpm prisma migrate deploy
pnpm seed
~~~

O seed apaga os dados existentes e recria duas empresas, clientes, serviços e agendamentos em diferentes estados. A primeira barbearia tem três profissionais no total, incluindo um inativo; a segunda tem dois ativos. Use `pnpm seed` somente em um banco de demonstração ou teste.

## Executar

API:

~~~bash
pnpm run start:dev
~~~

Frontend, em outro terminal:

~~~bash
cd frontend
pnpm install
pnpm run dev
~~~

O frontend usa http://localhost:5173. Para alterar a URL da API, defina VITE_API_URL no ambiente do frontend.

## Fluxo principal

1. A atendente escolhe uma barbearia em /empresas.
2. A empresa atual fica visível no cabeçalho e é enviada à API pelo header x-empresa-id.
3. O dashboard mostra os agendamentos ainda não finalizados.
4. Em Novo agendamento, a atendente escolhe cliente, profissional, serviços, data e horário livre.
5. Ao concluir, cancelar ou registrar falta, o sistema pede confirmação e encerra o agendamento.
6. Alterar empresa limpa o contexto atual e volta à tela de seleção.

No dashboard, “pendente” significa que o status ainda é `AGENDADO`. Agendamentos cuja hora de início já passou ficam destacados como atrasados. A recepcionista confirma o resultado e decide se conclui, cancela ou registra falta.

## Decisões do produto

- A recepcionista é o público principal; por isso o fluxo usa textos claros, botões grandes e poucos passos.
- Clientes podem ser encontrados por parte do nome ou telefone.
- Cliente novo pode ser cadastrado rapidamente dentro do fluxo de agendamento.
- Cliente com qualquer agendamento vinculado não pode ser excluído; assim nome e vínculo continuam disponíveis no histórico.
- Profissional que saiu deve ser desativado. Profissionais com histórico não podem ser excluídos.
- Profissional com agendamento ativo não pode ser desativado até que o atendimento seja encerrado.
- Profissional inativo não recebe novos agendamentos.
- O preço é copiado para precoCobrado no momento do agendamento; alterações futuras do serviço não mudam o histórico.
- A duração de um serviço não pode ser alterada enquanto existir agendamento ativo, para não comprometer a grade de horários.
- Serviços vinculados a agendamentos não podem ser excluídos.
- O backend valida empresa, cliente, profissional, serviços e conflitos; as regras não ficam somente no frontend.
- A tela sugere horários em intervalos de 30 minutos entre 08:00 e 20:00, considerando a duração total dos serviços. A API valida novamente os conflitos e também impede agendamentos fora desse período no horário de Brasília.
- Login não foi implementado porque não faz parte do cenário definido no documento do desafio.
- O cabeçalho `x-empresa-id` separa o contexto de operação, mas não é autenticação. O sistema confia nesse cabeçalho porque o cenário não prevê login.
- Preços aceitam no máximo duas casas decimais. Relatórios financeiros, caixa e configuração de horário por profissional ficaram fora do escopo.
- O CORS aceita apenas as origens configuradas em `FRONTEND_URL`; em produção, configure o endereço real do front-end.

## Testes e validação

As decisões de produto estão documentadas em [docs/decisoes-base.md](docs/decisoes-base.md) e [docs/decisoes-cadastros.md](docs/decisoes-cadastros.md). O arquivo [routes.http](routes.http) traz exemplos de chamadas manuais para conferir rotas e regras.

~~~bash
pnpm run build
pnpm run test
pnpm run test:e2e
~~~

Os testes automatizados atuais são básicos: há um teste da rota inicial em cada comando, e eles não cobrem todas as regras do produto. Use também os exemplos de `routes.http` e confira manualmente os fluxos da interface. A migration que torna os vínculos obrigatórios exige que os dados existentes já tenham empresa, cliente e profissional associados. Faça backup e corrija registros sem esses vínculos antes de aplicá-la.

Em um banco que já tinha dados antes desta versão, confira antes de migrar:

~~~sql
SELECT COUNT(*) FROM clientes WHERE empresaId IS NULL;
SELECT COUNT(*) FROM profissionais WHERE empresaId IS NULL;
SELECT COUNT(*) FROM servicos WHERE empresaId IS NULL;
SELECT COUNT(*) FROM agendamentos WHERE empresaId IS NULL OR clienteId IS NULL OR profissionalId IS NULL;
~~~

Os resultados precisam ser zero. Se não forem, associe os registros à empresa, cliente e profissional corretos antes de executar `pnpm prisma migrate deploy`; não atribua tudo automaticamente à primeira barbearia.
## Funcionalidades recentes

- O dashboard possui filtros combinados por data, profissional, horário e cliente. A busca de cliente aceita nome ou telefone.
- Os filtros ficam em um painel compacto dentro do dashboard, junto dos resumos e da lista de agendamentos.
- Um agendamento só pode ser marcado como `CONCLUIDO` a partir de 10 minutos antes do horário marcado. A regra é validada no frontend e no backend.
- A tela `/empresas` permite cadastrar uma nova empresa com nome, CNPJ e telefone opcional.
- O CNPJ é normalizado, validado e não pode ser duplicado.
- Empresas podem ser excluídas pela tela de seleção. A exclusão é uma desativação (`ativa = false`) para preservar clientes, serviços e histórico de agendamentos.
- As ações de editar, excluir e desativar/reativar usam ícones com `title` e `aria-label`.
- A API possui a rota `DELETE /empresas/:id` para desativar uma empresa.

As melhorias foram organizadas na branch `feature/adiciona-melhorias-sistemas(aula)`.
