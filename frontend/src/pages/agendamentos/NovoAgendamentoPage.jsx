import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../api.js'
import { useEmpresa } from '../../context/EmpresaContext.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import ApiIndisponivel from '../../components/ApiIndisponivel.jsx'
import ClienteRapidoModal from '../clientes/ClienteRapidoModal.jsx'

const HORA_INICIAL = 8
const HORA_FINAL = 20
const INTERVALO_MIN = 30

const hojeLocal = () => {
  const agora = new Date()
  const ano = agora.getFullYear()
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  const dia = String(agora.getDate()).padStart(2, '0')
  return ano + '-' + mes + '-' + dia
}

const formatarHora = (valor) =>
  new Date(valor).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

const horarioISO = (data, hora) => data + 'T' + hora + ':00-03:00'

const formatarHorario = (minutos) =>
  String(Math.floor(minutos / 60)).padStart(2, '0') + ':' + String(minutos % 60).padStart(2, '0')

const intervaloColide = (inicio, fim, ocupado) => {
  const inicioOcupado = new Date(ocupado.inicio).getTime()
  const fimOcupado = new Date(ocupado.fim).getTime()
  return inicio < fimOcupado && fim > inicioOcupado
}

export default function NovoAgendamentoPage() {
  const { empresa } = useEmpresa()
  const toast = useToast()
  const [clientes, setClientes] = useState([])
  const [profissionais, setProfissionais] = useState([])
  const [servicos, setServicos] = useState([])
  const [ocupados, setOcupados] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)
  const [consultandoAgenda, setConsultandoAgenda] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [modalCliente, setModalCliente] = useState(false)
  const [buscaCliente, setBuscaCliente] = useState('')
  const [form, setForm] = useState({
    clienteId: '',
    profissionalId: '',
    data: hojeLocal(),
    hora: '',
    servicoIds: [],
  })

  const carregarOpcoes = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    try {
      const [listaClientes, listaProfissionais, listaServicos] = await Promise.all([
        api.get('/clientes'),
        api.get('/profissionais?ativos=true'),
        api.get('/servicos'),
      ])
      setClientes(Array.isArray(listaClientes) ? listaClientes : [])
      setProfissionais(Array.isArray(listaProfissionais) ? listaProfissionais : [])
      setServicos(Array.isArray(listaServicos) ? listaServicos : [])
    } catch (error) {
      setErro(error.message)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregarOpcoes()
  }, [carregarOpcoes, empresa?.id])

  useEffect(() => {
    if (!form.profissionalId || !form.data) {
      setOcupados([])
      return undefined
    }

    let cancelado = false
    setOcupados([])
    setConsultandoAgenda(true)
    api.get('/agendamentos/agenda?profissionalId=' + form.profissionalId + '&data=' + form.data)
      .then((dados) => {
        if (!cancelado) setOcupados(Array.isArray(dados) ? dados : [])
      })
      .catch((error) => {
        if (!cancelado) toast.error(error.message)
      })
      .finally(() => {
        if (!cancelado) setConsultandoAgenda(false)
      })

    return () => {
      cancelado = true
    }
  }, [form.profissionalId, form.data, toast])

  const servicosSelecionados = useMemo(
    () => servicos.filter((servico) => form.servicoIds.includes(servico.id)),
    [servicos, form.servicoIds],
  )

  const duracaoTotal = servicosSelecionados.reduce((total, servico) => total + servico.duracaoMin, 0)
  const clientesFiltrados = clientes.filter((cliente) => {
    const termo = buscaCliente.trim().toLocaleLowerCase()
    return !termo || cliente.nome.toLocaleLowerCase().includes(termo) || cliente.telefone.includes(termo)
  })

  const horarios = useMemo(() => {
    if (!form.data || !form.profissionalId || !duracaoTotal) return []
    const agora = Date.now()
    const resultado = []
    for (let minutos = HORA_INICIAL * 60; minutos + duracaoTotal <= HORA_FINAL * 60; minutos += INTERVALO_MIN) {
      const hora = formatarHorario(minutos)
      const inicio = new Date(horarioISO(form.data, hora)).getTime()
      const fim = inicio + duracaoTotal * 60_000
      const passado = inicio <= agora
      const indisponivel = passado || ocupados.some((ocupado) => intervaloColide(inicio, fim, ocupado))
      resultado.push({ hora, indisponivel })
    }
    return resultado
  }, [form.data, form.profissionalId, duracaoTotal, ocupados])

  function alterarCampo(campo, valor) {
    setForm((atual) => ({
      ...atual,
      [campo]: valor,
      ...(campo === 'profissionalId' || campo === 'data' ? { hora: '' } : {}),
    }))
  }

  function alternarServico(id) {
    setForm((atual) => ({
      ...atual,
      servicoIds: atual.servicoIds.includes(id)
        ? atual.servicoIds.filter((servicoId) => servicoId !== id)
        : [...atual.servicoIds, id],
      hora: '',
    }))
  }

  function adicionarCliente(cliente) {
    setClientes((atuais) => [...atuais, cliente].sort((a, b) => a.nome.localeCompare(b.nome)))
    setForm((atual) => ({ ...atual, clienteId: String(cliente.id) }))
    setBuscaCliente('')
  }

  async function salvar(evento) {
    evento.preventDefault()
    const clienteId = Number(form.clienteId)
    const profissionalId = Number(form.profissionalId)
    if (!clienteId || !profissionalId || !form.hora || form.servicoIds.length === 0) {
      toast.error('Preencha cliente, profissional, serviços e horário')
      return
    }

    const horarioEscolhido = horarios.find((item) => item.hora === form.hora)
    if (!horarioEscolhido || horarioEscolhido.indisponivel) {
      toast.error('Escolha um horário livre')
      return
    }

    setSalvando(true)
    try {
      await api.post('/agendamentos', {
        clienteId,
        profissionalId,
        inicio: horarioISO(form.data, form.hora),
        servicoIds: form.servicoIds,
      })
      toast.success('Agendamento criado com sucesso')
      setForm({ clienteId: '', profissionalId: '', data: hojeLocal(), hora: '', servicoIds: [] })
      setOcupados([])
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSalvando(false)
    }
  }

  if (carregando) return <section><h1>Novo agendamento</h1><p>Carregando opções...</p></section>
  if (erro) return <section><h1>Novo agendamento</h1><ApiIndisponivel mensagem={erro} onTentarNovamente={carregarOpcoes} /></section>

  return (
    <section>
      <h1>Novo agendamento</h1>
      <p className="selecao-ajuda">Escolha os dados e veja somente os horários livres para o profissional.</p>

      <form className="card formulario" onSubmit={salvar} noValidate>
        <div className="campo">
          <label htmlFor="agendamento-busca-cliente">Cliente</label>
          <div className="campo-com-acao">
            <input
              id="agendamento-busca-cliente"
              type="search"
              value={buscaCliente}
              onChange={(evento) => setBuscaCliente(evento.target.value)}
              placeholder="Buscar por nome ou telefone"
              disabled={salvando}
            />
            <button type="button" className="btn btn-secundario" onClick={() => setModalCliente(true)} disabled={salvando}>
              Novo cliente
            </button>
          </div>
          <select
            aria-label="Selecionar cliente"
            value={form.clienteId}
            onChange={(evento) => alterarCampo('clienteId', evento.target.value)}
            disabled={salvando}
          >
            <option value="">Selecione um cliente</option>
            {clientesFiltrados.map((cliente) => <option key={cliente.id} value={cliente.id}>{cliente.nome} — {cliente.telefone}</option>)}
          </select>
        </div>

        <div className="campos-linha">
          <div className="campo">
            <label htmlFor="agendamento-profissional">Profissional</label>
            <select id="agendamento-profissional" value={form.profissionalId} onChange={(evento) => alterarCampo('profissionalId', evento.target.value)} disabled={salvando}>
              <option value="">Selecione um profissional</option>
              {profissionais.map((profissional) => <option key={profissional.id} value={profissional.id}>{profissional.nome}</option>)}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="agendamento-data">Data</label>
            <input id="agendamento-data" type="date" min={hojeLocal()} value={form.data} onChange={(evento) => alterarCampo('data', evento.target.value)} disabled={salvando} />
          </div>
        </div>

        <fieldset className="campo campo-servicos">
          <legend>Serviços</legend>
          {servicos.length === 0 && <p>Nenhum serviço cadastrado.</p>}
          {servicos.map((servico) => (
            <label className="opcao-servico" key={servico.id}>
              <input type="checkbox" checked={form.servicoIds.includes(servico.id)} onChange={() => alternarServico(servico.id)} disabled={salvando} />
              <span>{servico.nome} — {servico.duracaoMin} min</span>
            </label>
          ))}
          {duracaoTotal > 0 && <small>Duração total: {duracaoTotal} minutos</small>}
        </fieldset>

        <div className="campo">
          <label htmlFor="agendamento-hora">Horário</label>
          {!form.profissionalId || !duracaoTotal ? (
            <p className="aviso">Selecione profissional e serviço para consultar os horários.</p>
          ) : consultandoAgenda ? (
            <p>Consultando agenda...</p>
          ) : (
            <select id="agendamento-hora" value={form.hora} onChange={(evento) => alterarCampo('hora', evento.target.value)} disabled={salvando}>
              <option value="">Selecione um horário livre</option>
              {horarios.map(({ hora, indisponivel }) => <option key={hora} value={hora} disabled={indisponivel}>{hora}{indisponivel ? ' — ocupado ou indisponível' : ''}</option>)}
            </select>
          )}
          {ocupados.length > 0 && <small>Horários já ocupados: {ocupados.map((ocupado) => formatarHora(ocupado.inicio) + '–' + formatarHora(ocupado.fim)).join(', ')}</small>}
        </div>

        <div className="formulario-acoes">
          <button type="submit" className="btn btn-primario btn-grande" disabled={salvando || consultandoAgenda}>
            {salvando ? 'Salvando...' : 'Marcar agendamento'}
          </button>
        </div>
      </form>

      <ClienteRapidoModal open={modalCliente} onClose={() => setModalCliente(false)} onCreated={adicionarCliente} />
    </section>
  )
}
