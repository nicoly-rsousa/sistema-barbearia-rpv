# Decisões da base do sistema (parte da Nicoly)

Este documento explica as decisões da fundação do front-end, das empresas e dos serviços.
As decisões abaixo foram fechadas pelo grupo para a entrega.

---

## 1. Quem utiliza o sistema?

A Marina é recepcionista de uma barbearia com três barbeiros. O dono tem uma segunda loja, e ela cobre as ligações de lá em alguns horários. Ela registra cerca de 40 a 60 atendimentos por dia, principalmente por telefone e WhatsApp. O fluxo precisa ser legível, rápido e fácil de corrigir quando um horário não estiver disponível.

## 2. Quais são as principais dificuldades da recepcionista?

- Trocar entre duas lojas sem perceber e registrar o pedido na empresa errada.
- Evitar conflito de horários para o mesmo barbeiro.
- Perder tempo procurando um cliente ou sair do agendamento para cadastrar um novo.
- Esquecer de encerrar um atendimento no dashboard.

Por isso o visual usa botões grandes, textos legíveis e um menu fixo e curto.

## 3. Como o sistema identifica a empresa atual?

1. Ao entrar, se não houver empresa escolhida, o usuário vai para a tela de seleção (`/empresas`).
2. A escolha (`id` e `nome`) é guardada pelo `EmpresaContext` no `localStorage`.
3. A camada `api.js` lê esse mesmo `id` e envia o cabeçalho `x-empresa-id` em todas as requisições, **exceto** nas rotas `/empresas`.
4. O back-end exige o cabeçalho (decorator `EmpresaId`) e usa esse valor em todas as consultas.

Fluxo: seleção da empresa → contexto/localStorage → `x-empresa-id` → API → serviços da empresa.

## 4. Como evitar registros na empresa errada?

- O nome da empresa atual fica sempre em destaque no cabeçalho.
- O back-end grava e busca sempre usando o `empresaId` do cabeçalho; um serviço de outra empresa responde 404 (`Serviço não encontrado`) para consulta, edição e exclusão.
- `empresaId` é obrigatório no banco para clientes, profissionais, serviços e agendamentos, além de ser validado nas rotas.
- As telas do sistema só abrem se houver uma empresa selecionada.

Limite conhecido: não há login, então o back-end confia no cabeçalho enviado pelo navegador.

## 5. O que acontece quando a empresa é alterada?

- "Alterar empresa" (final do menu lateral) limpa a empresa atual e leva de volta à seleção.
- Ao escolher outra empresa, as telas carregam novamente os dados da nova empresa.
- Formulários abertos na troca são descartados.

## 6. Como o sistema informa que a API está indisponível?

A tela mostra "Não foi possível carregar os dados", a mensagem `Não foi possível conectar ao servidor`
e o botão **Tentar novamente**, evitando telas em branco.
Falhas de conexão do banco retornam uma mensagem de indisponibilidade; erros inesperados são registrados no log e a API mostra uma mensagem genérica em português, sem expor detalhes internos.

## 7. Como informa quando a API demora?

Se a resposta passar de 10 segundos, a requisição é interrompida e aparece
`O servidor está demorando para responder`.

Atenção: em criação, edição ou exclusão, o servidor pode ter concluído a operação mesmo assim.
Por isso, antes de repetir a ação, é recomendável conferir a lista.

## 8. Como apresenta erros do back-end?

O `api.js` lê o campo `message` da resposta da API. Quando vier uma lista (erros de validação), os textos
são unidos com `; `. A mensagem é mostrada ao usuário: dentro do formulário (cadastro/edição) ou em aviso
na tela (exclusão). Não se esconde a mensagem do back-end.

## 9. Como protege o usuário contra exclusões acidentais?

- Toda exclusão pede confirmação (`ConfirmDialog`), mostrando o cadastro afetado.
- Clientes e profissionais ligados a qualquer agendamento não podem ser excluídos; o banco também restringe a operação para preservar o histórico.
- O back-end impede excluir serviço vinculado a agendamento da mesma empresa (409) e não altera agendamentos existentes.
- O preço cobrado fica salvo em cada agendamento (`precoCobrado`); por isso, ao editar o preço de um serviço, o sistema avisa:
  "Agendamentos já marcados mantêm o preço antigo."
- A duração do serviço não pode ser alterada enquanto houver agendamento `AGENDADO` vinculado, pois a mudança poderia comprometer a grade de horários.

## 10. Quais funcionalidades foram descartadas e por quê?

| Funcionalidade | Motivo |
|---|---|
| Login e autenticação | Não fazem parte dos requisitos informados. |
| Cadastro, edição e desativação de empresas pela interface | A tela é apenas de seleção; o gerenciamento de empresas não faz parte do fluxo diário da recepção. |
| Relatórios financeiros e controle de caixa | Ficaram fora do escopo do fluxo de atendimento e agendamento definido no desafio. |

O grupo decidiu aceitar preços com no máximo duas casas decimais. O CORS é restrito às origens listadas em `FRONTEND_URL`; em produção, deve ser configurado com o domínio real do front-end.
