import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useEmpresa } from '../../context/EmpresaContext.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ApiIndisponivel from '../../components/ApiIndisponivel.jsx'

const RESULTADOS = {
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
  FALTOU: 'Faltou',
}

const formatarData = (valor) =>
  new Date(valor).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  })

const formatarHora = (valor) =>
  new Date(valor).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

const nomesServicos = (agendamento) =>
  agendamento.servicos?.map(({ servico }) => servico?.nome).filter(Boolean).join(', ') || 'Serviço não informado'

const estaAtrasado = (agendamento) => new Date(agendamento.inicio).getTime() < Date.now()

const dataParaChave = (data) => {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

const nomeDia = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' })

function criarFiltrosDeDias() {
  const hoje = new Date()
  return Array.from({ length: 7 }, (_, indice) => {
    const data = new Date(hoje)
    data.setHours(12, 0, 0, 0)
    data.setDate(hoje.getDate() + indice)
    const chave = dataParaChave(data)
    const nome = indice === 0 ? 'Hoje' : indice === 1 ? 'Amanhã' : nomeDia.format(data).replace('.', '')
    return { chave, nome, numero: data.getDate() }
  })
}

export default function DashboardPage() {
  const { empresa } = useEmpresa()
  const toast = useToast()
  const [agendamentos, setAgendamentos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)
  const [resultadoPendente, setResultadoPendente] = useState(null)
  const [salvandoResultado, setSalvandoResultado] = useState(false)
  const [diaSelecionado, setDiaSelecionado] = useState('todos')
  const filtrosDeDias = useMemo(criarFiltrosDeDias, [])

  const agendamentosVisiveis = useMemo(() => {
    if (diaSelecionado === 'todos') return agendamentos
    return agendamentos.filter((agendamento) => dataParaChave(new Date(agendamento.inicio)) === diaSelecionado)
  }, [agendamentos, diaSelecionado])

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    try {
      const dados = await api.get('/agendamentos?status=AGENDADO')
      setAgendamentos(Array.isArray(dados) ? dados : [])
    } catch (error) {
      setErro(error.message)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar, empresa?.id])

  async function confirmarResultado() {
    if (!resultadoPendente || salvandoResultado) return
    setSalvandoResultado(true)
    try {
      await api.patch('/agendamentos/' + resultadoPendente.agendamento.id + '/status', {
        status: resultadoPendente.status,
      })
      toast.success('Agendamento marcado como ' + RESULTADOS[resultadoPendente.status].toLowerCase())
      setResultadoPendente(null)
      await carregar()
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSalvandoResultado(false)
    }
  }

  return (
    <section>
      <div className="titulo-linha">
        <div>
          <h1>Dashboard</h1>
          <p className="selecao-ajuda">Agendamentos que ainda precisam de atendimento ou encerramento.</p>
        </div>
        <button type="button" className="btn btn-secundario btn-grande" onClick={carregar} disabled={carregando}>
          Atualizar
        </button>
      </div>

      <div className="filtro-dias card" aria-label="Filtrar agendamentos por dia">
        <div className="filtro-dias-cabecalho">
          <strong>Agenda por dia</strong>
          <span>Exibindo {agendamentosVisiveis.length} de {agendamentos.length} agendamento(s)</span>
        </div>
        <div className="filtro-dias-menu" role="group" aria-label="Dias da agenda">
          <button
            type="button"
            className={'filtro-dia' + (diaSelecionado === 'todos' ? ' ativo' : '')}
            onClick={() => setDiaSelecionado('todos')}
          >
            <strong>Todos</strong>
            <span>os dias</span>
          </button>
          {filtrosDeDias.map((dia) => (
            <button
              type="button"
              className={'filtro-dia' + (diaSelecionado === dia.chave ? ' ativo' : '')}
              onClick={() => setDiaSelecionado(dia.chave)}
              key={dia.chave}
            >
              <strong>{dia.nome}</strong>
              <span>{dia.numero}</span>
            </button>
          ))}
        </div>
      </div>

      {carregando && <p>Carregando agendamentos...</p>}
      {!carregando && erro && <ApiIndisponivel mensagem={erro} onTentarNovamente={carregar} />}
      {!carregando && !erro && agendamentosVisiveis.length === 0 && (
        <div className="card estado-vazio">
          <h2>{agendamentos.length === 0 ? 'Nenhum agendamento pendente' : 'Nenhum agendamento neste dia'}</h2>
          <p>Os novos horários marcados aparecerão aqui até serem concluídos, cancelados ou registrados como falta.</p>
        </div>
      )}

      {!carregando && !erro && agendamentosVisiveis.length > 0 && (
        <div className="agendamentos-lista">
          {agendamentosVisiveis.map((agendamento) => (
            <article className={'card agendamento-card' + (estaAtrasado(agendamento) ? ' agendamento-atrasado' : '')} key={agendamento.id}>
              <div className="agendamento-horario">
                <strong>{formatarHora(agendamento.inicio)}</strong>
                <span>{formatarData(agendamento.inicio)}</span>
                {estaAtrasado(agendamento) && <span className="agendamento-alerta">Atrasado</span>}
              </div>
              <div className="agendamento-detalhes">
                <h2>{agendamento.cliente?.nome || 'Cliente não informado'}</h2>
                <p>{agendamento.profissional?.nome || 'Profissional não informado'}</p>
                <p>{nomesServicos(agendamento)}</p>
              </div>
              <div className="agendamento-acoes">
                {Object.entries(RESULTADOS).map(([status, rotulo]) => (
                  <button
                    key={status}
                    type="button"
                    className={'btn btn-grande ' + (status === 'CONCLUIDO' ? 'btn-primario' : 'btn-secundario')}
                    onClick={() => setResultadoPendente({ agendamento, status })}
                  >
                    {rotulo}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={resultadoPendente !== null}
        title="Encerrar agendamento"
        message={resultadoPendente
          ? 'Confirmar "' + RESULTADOS[resultadoPendente.status].toLowerCase() + '" para o atendimento de ' + (resultadoPendente.agendamento.cliente?.nome ?? 'cliente') + '? Essa decisão não pode ser desfeita.'
          : ''}
        confirmLabel={salvandoResultado ? 'Salvando...' : 'Confirmar'}
        danger={resultadoPendente?.status !== 'CONCLUIDO'}
        onConfirm={confirmarResultado}
        onCancel={() => !salvandoResultado && setResultadoPendente(null)}
      />
    </section>
  )
}
