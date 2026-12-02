# Decisões de cadastro — parte da Mhell

## Como o atendente acha um cliente sabendo só parte da informação?

A Marina pode digitar um pedaço do nome ou do telefone no campo de busca. A tela espera
300 ms depois da última tecla antes de consultar `GET /clientes?busca=...`; assim evita
uma chamada por tecla durante as 40 a 60 ligações e conversas de WhatsApp do dia. O
back-end procura por trecho do nome ou do telefone e mostra os resultados em ordem
alfabética, sempre dentro da empresa selecionada. Isso ajuda a encontrar alguém mesmo
quando a recepcionista só ouviu parte do nome ou lembra alguns dígitos.

## Onde e quando se cadastra cliente novo?

Na tela de Clientes, há um cadastro completo para incluir e editar informações. Mas, se
a Marina está com o cliente na linha para marcar um horário, não precisa interromper o
atendimento para trocar de tela: o cadastro rápido pede somente nome e telefone e
devolve o cliente recém-criado para o agendamento. O telefone fica limitado a 10 ou 11
dígitos e não pode se repetir dentro da mesma barbearia.

## O que acontece com profissional que saiu mas tem histórico?

O profissional é desativado, não excluído. Continua visível como inativo, em cinza, e
seus agendamentos antigos permanecem ligados ao cadastro. Ele não deve receber novos
agendamentos enquanto estiver inativo, mas o histórico da barbearia continua íntegro.
Se voltar a trabalhar, pode ser reativado.

## Quando um cliente pode ser excluído?

O cliente só pode ser excluído se não tiver nenhum agendamento vinculado. Mesmo um atendimento concluído, cancelado ou marcado como falta mantém o vínculo com o cadastro para que o histórico continue mostrando quem foi atendido. O banco também restringe a exclusão como proteção adicional.

Um profissional com agendamento `AGENDADO` não pode ser desativado. Profissionais com qualquer histórico não podem ser excluídos; quando alguém sai da barbearia, a recepção deve desativar o cadastro. Assim, os agendamentos antigos continuam associados ao profissional.

## O que foi descartado e por quê?

| Alternativa descartada | Motivo |
|---|---|
| Excluir cliente ou profissional com histórico | O histórico precisa manter o vínculo com a pessoa; por isso a API e as chaves estrangeiras bloqueiam a exclusão. Para profissional que saiu, usa-se desativação. |
| Cadastrar cliente somente em uma tela separada | Obriga a Marina a sair do fluxo do agendamento no meio de uma ligação. O cadastro completo continua disponível, e o modal rápido atende o caso urgente com apenas nome e telefone. |
