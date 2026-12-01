import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useEmpresa } from '../../context/EmpresaContext.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ApiIndisponivel from '../../components/ApiIndisponivel.jsx'
import Icon from '../../components/Icon.jsx'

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

const nomeDia = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })

function criarFiltrosDeDias() {
  const hoje = new Date()
  return Array.from({ length: 7 }, (_, indice) => {
    const data = new Date(hoje)
    data.setHours(12, 0, 0, 0)
    data.setDate(hoje.getDate() + indice)
    const chave = dataParaChave(data)
    const nome = nomeDia.format(data)
    const label = indice === 0 ? `Hoje · ${nome}` : indice === 1 ? `Amanhã · ${nome}` : nome
    return { chave, label, numero: data.getDate() }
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
  const filtrosDeDias = useMemo(criarFiltrosDeDias, [])
  const [diaSelecionado, setDiaSelecionado] = useState(() => dataParaChave(new Date()))

  const agendamentosVisiveis = useMemo(() => {
    if (diaSelecionado === 'todos') return agendamentos
    return agendamentos.filter((agendamento) => dataParaChave(new Date(agendamento.inicio)) === diaSelecionado)
  }, [agendamentos, diaSelecionado])

  const agendamentosAtrasados = agendamentosVisiveis.filter(estaAtrasado).length
  const profissionaisDoDia = new Set(
    agendamentosVisiveis.map((agendamento) => agendamento.profissionalId || agendamento.profissional?.id).filter(Boolean),
  ).size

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
        <div className="dashboard-filtros">
          <label htmlFor="dashboard-data">Data dos agendamentos</label>
          <div className="dashboard-filtros-acoes">
            <select id="dashboard-data" value={diaSelecionado} onChange={(evento) => setDiaSelecionado(evento.target.value)}>
              <option value="todos">Todos os dias</option>
              {filtrosDeDias.map((dia) => <option key={dia.chave} value={dia.chave}>{dia.label}</option>)}
            </select>
            <button type="button" className="btn btn-secundario btn-grande" onClick={carregar} disabled={carregando}>
              <Icon name="refresh" size={16} />
              Atualizar
            </button>
          </div>
        </div>
      </div>

      <div className="dashboard-resumos" aria-label="Resumo dos agendamentos">
        <article className="dashboard-resumo">
          <span>Pendentes</span>
          <strong>{agendamentosVisiveis.length}</strong>
        </article>
        <article className="dashboard-resumo">
          <span>Atrasados</span>
          <strong className="perigo">{agendamentosAtrasados}</strong>
        </article>
        <article className="dashboard-resumo">
          <span>Profissionais</span>
          <strong>{profissionaisDoDia}</strong>
        </article>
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
