# Sistema de Barbearia

Sistema para a recepção de duas barbearias. A atendente escolhe a empresa atual, consulta clientes, profissionais e serviços, marca horários e encerra os atendimentos pelo dashboard.

## Requisitos

- Node.js 20 ou superior
- pnpm
- MySQL 8

## Configuração local

1. Crie um banco MySQL vazio, por exemplo o banco chamado barbearia.
2. Copie .env.example para .env e ajuste DATABASE_URL.
3. Instale as dependências e gere o cliente Prisma:

~~~bash
pnpm install
pnpm prisma generate
pnpm prisma migrate deploy
pnpm seed
~~~

O seed cria duas empresas, clientes, profissionais ativos e inativos, serviços e agendamentos em diferentes estados.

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

O frontend usa http://localhost:3000 por padrão. Para alterar a URL da API, defina VITE_API_URL no ambiente do frontend.

## Fluxo principal

1. A atendente escolhe uma barbearia em /empresas.
2. A empresa atual fica visível no cabeçalho e é enviada à API pelo header x-empresa-id.
3. O dashboard mostra os agendamentos ainda não finalizados.
4. Em Novo agendamento, a atendente escolhe cliente, profissional, serviços, data e horário livre.
5. Ao concluir, cancelar ou registrar falta, o sistema pede confirmação e encerra o agendamento.
6. Alterar empresa limpa o contexto atual e volta à tela de seleção.

## Decisões do produto

- A recepcionista é o público principal; por isso o fluxo usa textos claros, botões grandes e poucos passos.
- Clientes podem ser encontrados por parte do nome ou telefone.
- Cliente novo pode ser cadastrado rapidamente dentro do fluxo de agendamento.
- Cliente pode ser excluído quando não possui agendamento ativo; históricos concluídos, cancelados ou faltas não bloqueiam a exclusão.
- Profissional pode ser excluído quando não possui agendamento ativo; históricos concluídos, cancelados ou faltas são preservados.
- Profissional com agendamento ativo não pode ser desativado até que o atendimento seja encerrado.
- Profissional com agendamento ativo também não pode ser excluído.
- Profissional inativo não recebe novos agendamentos.
- O preço é copiado para precoCobrado no momento do agendamento; alterações futuras do serviço não mudam o histórico.
- A duração de um serviço não pode ser alterada enquanto existir agendamento ativo, para não comprometer a grade de horários.
- Serviços vinculados a agendamentos não podem ser excluídos.
- O backend valida empresa, cliente, profissional, serviços e conflitos; as regras não ficam somente no frontend.
- A tela sugere horários em intervalos de 30 minutos entre 08:00 e 20:00; o backend continua sendo a validação final do conflito.
- Login não foi implementado porque não faz parte do cenário definido no documento do desafio.

## Testes e validação

~~~bash
pnpm run build
pnpm run test
pnpm run test:e2e
~~~

Os arquivos em routes.http contêm exemplos manuais para testar isolamento entre empresas, validações, CORS e regras de cadastro.
