import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useEmpresa } from '../../context/EmpresaContext.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ApiIndisponivel from '../../components/ApiIndisponivel.jsx'
import Icon from '../../components/Icon.jsx'

// Mhell: define o formulário vazio compartilhado por cadastro e edição de clientes.
const FORM_VAZIO = { nome: '', telefone: '' }

// Mhell: lista e mantém cadastros de clientes limitados à empresa selecionada.
export default function ClientesPage() {
  const { empresa } = useEmpresa()
  const toast = useToast()
  const [clientes, setClientes] = useState([])
  const [busca, setBusca] = useState('')
  const [buscaAberta, setBuscaAberta] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [erroLista, setErroLista] = useState(null)
  const [formAberto, setFormAberto] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [form, setForm] = useState(FORM_VAZIO)
  const [salvando, setSalvando] = useState(false)
  const [paraExcluir, setParaExcluir] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const ultimaBusca = useRef(0)

  // Mhell: consulta a API por nome ou telefone e descarta respostas antigas.
  const carregar = useCallback(async () => {
    const buscaAtual = ++ultimaBusca.current
    setCarregando(true)
    setErroLista(null)
    try {
      const caminho = '/clientes?busca=' + encodeURIComponent(busca.trim())
      const dados = await api.get(caminho)
      if (buscaAtual === ultimaBusca.current) setClientes(Array.isArray(dados) ? dados : [])
    } catch (erro) {
      if (buscaAtual === ultimaBusca.current) setErroLista(erro.message)
    } finally {
      if (buscaAtual === ultimaBusca.current) setCarregando(false)
    }
  }, [busca])

  // Mhell: espera 300 ms após a última tecla antes de consultar a lista.
  useEffect(() => {
    const temporizador = setTimeout(carregar, 300)
    return () => {
      clearTimeout(temporizador)
      ultimaBusca.current++
    }
  }, [carregar, empresa?.id])

  // Mhell: abre o formulário limpo para inserir um novo cliente.
  function abrirNovo() {
    setEditandoId(null)
    setForm(FORM_VAZIO)
    setFormAberto(true)
  }

  // Mhell: carrega os dados do cliente escolhido no formulário de edição.
  function abrirEdicao(cliente) {
    setEditandoId(cliente.id)
    setForm({ nome: cliente.nome, telefone: cliente.telefone })
    setFormAberto(true)
  }

  // Mhell: limpa o formulário e retorna à lista de clientes.
  function fecharForm() {
    setFormAberto(false)
    setEditandoId(null)
    setForm(FORM_VAZIO)
  }

  // Mhell: salva cliente novo ou editado e informa falhas com a mensagem da API.
  async function salvar(evento) {
    evento.preventDefault()
    const nome = form.nome.trim()
    const telefone = form.telefone.replace(/\D/g, '')
    if (!nome) {
      toast.error('Informe o nome do cliente')
      return
    }
    if (!/^\d{10,11}$/.test(telefone)) {
      toast.error('Telefone deve ter DDD + Número, só dígitos (10 ou 11)')
      return
    }

    setSalvando(true)
    try {
      if (editandoId === null) {
        await api.post('/clientes', { nome, telefone })
        toast.success('Cliente cadastrado com sucesso')
      } else {
        await api.patch(`/clientes/${editandoId}`, { nome, telefone })
        toast.success('Cliente atualizado com sucesso')
      }
      fecharForm()
      await carregar()
    } catch (erro) {
      toast.error(erro.message)
    } finally {
      setSalvando(false)
    }
  }

  // Mhell: exclui apenas após confirmação e apresenta a resposta de erro do servidor.
  async function confirmarExclusao() {
    if (!paraExcluir || excluindo) return
    setExcluindo(true)
    try {
      await api.delete(`/clientes/${paraExcluir.id}`)
      toast.success('Cliente excluído com sucesso')
      setParaExcluir(null)
      await carregar()
    } catch (erro) {
      toast.error(erro.message)
      setParaExcluir(null)
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <section>
      <div className="titulo-linha">
        <h1>Clientes</h1>
        {!formAberto && (
          <button type="button" className="btn btn-primario btn-grande" onClick={abrirNovo}>
            Novo cliente
          </button>
        )}
      </div>

      <div className="card card-busca-clientes">
        <div className="campo">
          <div className="campo-busca-cabecalho">
            <label htmlFor="clientes-busca">Buscar por nome ou telefone</label>
            <button
              type="button"
              className="btn btn-secundario btn-icone-busca"
              onClick={() => setBuscaAberta((aberta) => !aberta)}
              title="Pesquisar clientes"
              aria-label="Abrir busca de clientes"
            >
              <Icon name="search" size={16} />
            </button>
          </div>
          {buscaAberta && (
            <input
              id="clientes-busca"
              type="search"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              placeholder="Digite parte do nome ou telefone"
              aria-label="Pesquisar cliente por nome ou telefone"
              autoFocus
            />
          )}
        </div>
      </div>

      {formAberto && (
        <form className="card formulario" onSubmit={salvar} noValidate>
          <h2>{editandoId === null ? 'Novo cliente' : 'Editar cliente'}</h2>
          <div className="campo">
            <label htmlFor="cliente-nome">Nome</label>
            <input
              id="cliente-nome"
              type="text"
              value={form.nome}
              onChange={(evento) => setForm((atual) => ({ ...atual, nome: evento.target.value }))}
              disabled={salvando}
              autoFocus
            />
          </div>
          <div className="campo">
            <label htmlFor="cliente-telefone">Telefone (DDD + número)</label>
            <input
              id="cliente-telefone"
              type="tel"
              inputMode="numeric"
              maxLength={11}
              placeholder="Ex.: 11987654321"
              value={form.telefone}
              onChange={(evento) => setForm((atual) => ({
                ...atual,
                telefone: evento.target.value.replace(/\D/g, '').slice(0, 11),
              }))}
              disabled={salvando}
            />
          </div>
          <div className="formulario-acoes">
            <button type="button" className="btn btn-secundario btn-grande" onClick={fecharForm} disabled={salvando}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario btn-grande" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar cliente'}
            </button>
          </div>
        </form>
      )}

      {carregando && <p>Carregando clientes...</p>}
      {!carregando && erroLista && <ApiIndisponivel mensagem={erroLista} onTentarNovamente={carregar} />}
      {!carregando && !erroLista && clientes.length === 0 && (
        <div className="card">
          <p>{busca ? 'Nenhum cliente encontrado para essa busca.' : 'Nenhum cliente cadastrado ainda.'}</p>
        </div>
      )}
      {!carregando && !erroLista && clientes.length > 0 && (
        <div className="card tabela-caixa">
          <table className="tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Telefone</th>
                <th className="coluna-acoes">Ações</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((cliente) => (
                <tr key={cliente.id}>
                  <td>{cliente.nome}</td>
                  <td>{cliente.telefone}</td>
                  <td className="coluna-acoes">
                    <button type="button" className="btn btn-secundario btn-grande btn-acao-icone" title="Editar cliente" aria-label="Editar cliente" onClick={() => abrirEdicao(cliente)}>
                      <Icon name="edit" size={17} />
                    </button>
                    <button type="button" className="btn btn-perigo btn-grande btn-acao-icone" title="Excluir cliente" aria-label="Excluir cliente" onClick={() => setParaExcluir(cliente)}>
                      <Icon name="trash" size={17} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={paraExcluir !== null}
        title="Excluir cliente"
        message={`Deseja realmente excluir o cliente "${paraExcluir?.nome ?? ''}"? Clientes com agendamentos vinculados não podem ser excluídos; isso preserva o histórico.`}
        confirmLabel={excluindo ? 'Excluindo...' : 'Excluir'}
        danger
        onConfirm={confirmarExclusao}
        onCancel={() => !excluindo && setParaExcluir(null)}
      />
    </section>
  )
}
