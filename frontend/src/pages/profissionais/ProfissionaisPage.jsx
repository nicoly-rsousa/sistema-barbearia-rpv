import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useEmpresa } from '../../context/EmpresaContext.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import ApiIndisponivel from '../../components/ApiIndisponivel.jsx'
import Icon from '../../components/Icon.jsx'

// Mhell: lista, cadastra, edita e altera o estado dos profissionais sem apagar histórico.
export default function ProfissionaisPage() {
  const { empresa } = useEmpresa()
  const toast = useToast()
  const [profissionais, setProfissionais] = useState([])
  const [busca, setBusca] = useState('')
  const [buscaAberta, setBuscaAberta] = useState(false)
  const [carregando, setCarregando] = useState(true)
  const [erroLista, setErroLista] = useState(null)
  const [formAberto, setFormAberto] = useState(false)
  const [editandoId, setEditandoId] = useState(null)
  const [nome, setNome] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [alteracaoPendente, setAlteracaoPendente] = useState(null)
  const [alterandoEstado, setAlterandoEstado] = useState(false)
  const [exclusaoPendente, setExclusaoPendente] = useState(null)
  const [excluindo, setExcluindo] = useState(false)

  // Mhell: carrega todos os profissionais, inclusive os inativos, da empresa atual.
  const carregar = useCallback(async () => {
    setCarregando(true)
    setErroLista(null)
    try {
      const dados = await api.get('/profissionais')
      setProfissionais(Array.isArray(dados) ? dados : [])
    } catch (erro) {
      setErroLista(erro.message)
    } finally {
      setCarregando(false)
    }
  }, [])

  // Mhell: atualiza os dados ao abrir a tela ou trocar de empresa.
  useEffect(() => {
    carregar()
  }, [carregar, empresa?.id])

  // Mhell: prepara o formulário para um novo profissional ativo.
  function abrirNovo() {
    setEditandoId(null)
    setNome('')
    setFormAberto(true)
  }

  // Mhell: preenche o formulário com o profissional escolhido para edição.
  function abrirEdicao(profissional) {
    setEditandoId(profissional.id)
    setNome(profissional.nome)
    setFormAberto(true)
  }

  // Mhell: fecha o formulário sem alterar o cadastro.
  function fecharForm() {
    setFormAberto(false)
    setEditandoId(null)
    setNome('')
  }

  // Mhell: cria ou atualiza profissional e mostra mensagens devolvidas pela API.
  async function salvar(evento) {
    evento.preventDefault()
    const nomeLimpo = nome.trim()
    if (!nomeLimpo) {
      toast.error('Informe o nome do profissional')
      return
    }

    setSalvando(true)
    try {
      if (editandoId === null) {
        await api.post('/profissionais', { nome: nomeLimpo })
        toast.success('Profissional cadastrado com sucesso')
      } else {
        await api.patch(`/profissionais/${editandoId}`, { nome: nomeLimpo })
        toast.success('Profissional atualizado com sucesso')
      }
      fecharForm()
      await carregar()
    } catch (erro) {
      toast.error(erro.message)
    } finally {
      setSalvando(false)
    }
  }

  // Mhell: ativa ou desativa após confirmação, preservando todos os agendamentos anteriores.
  async function confirmarAlteracaoEstado() {
    if (!alteracaoPendente || alterandoEstado) return
    setAlterandoEstado(true)
    try {
      await api.patch(`/profissionais/${alteracaoPendente.id}`, {
        ativo: !alteracaoPendente.ativo,
      })
      toast.success(alteracaoPendente.ativo ? 'Profissional desativado' : 'Profissional reativado')
      setAlteracaoPendente(null)
      await carregar()
    } catch (erro) {
      toast.error(erro.message)
      setAlteracaoPendente(null)
    } finally {
      setAlterandoEstado(false)
    }
  }

  async function confirmarExclusao() {
    if (!exclusaoPendente || excluindo) return
    setExcluindo(true)
    try {
      await api.delete(`/profissionais/${exclusaoPendente.id}`)
      toast.success('Profissional excluído com sucesso')
      setExclusaoPendente(null)
      await carregar()
    } catch (erro) {
      toast.error(erro.message)
      setExclusaoPendente(null)
    } finally {
      setExcluindo(false)
    }
  }

  const profissionaisVisiveis = profissionais.filter((profissional) => (
    profissional.nome.toLocaleLowerCase().includes(busca.trim().toLocaleLowerCase())
  ))

  return (
    <section>
      <div className="titulo-linha">
        <h1>Profissionais</h1>
        {!formAberto && (
          <button type="button" className="btn btn-primario btn-grande" onClick={abrirNovo}>
            Novo profissional
          </button>
        )}
      </div>

      <div className="card card-busca-profissionais">
        <div className="campo">
          <div className="campo-busca-cabecalho">
            <label htmlFor="profissionais-busca">Buscar profissional</label>
            <button
              type="button"
              className="btn btn-secundario btn-icone-busca"
              onClick={() => setBuscaAberta((aberta) => !aberta)}
              title="Pesquisar profissionais"
              aria-label="Abrir busca de profissionais"
            >
              <Icon name="search" size={16} />
            </button>
          </div>
          {buscaAberta && (
            <input
              id="profissionais-busca"
              type="search"
              value={busca}
              onChange={(evento) => setBusca(evento.target.value)}
              placeholder="Digite o nome do profissional"
              aria-label="Pesquisar profissional por nome"
              autoFocus
            />
          )}
        </div>
      </div>

      {formAberto && (
        <form className="card formulario" onSubmit={salvar} noValidate>
          <h2>{editandoId === null ? 'Novo profissional' : 'Editar profissional'}</h2>
          <div className="campo">
            <label htmlFor="profissional-nome">Nome</label>
            <input
              id="profissional-nome"
              type="text"
              value={nome}
              onChange={(evento) => setNome(evento.target.value)}
              disabled={salvando}
              autoFocus
            />
          </div>
          <div className="formulario-acoes">
            <button type="button" className="btn btn-secundario btn-grande" onClick={fecharForm} disabled={salvando}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario btn-grande" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar profissional'}
            </button>
          </div>
        </form>
      )}

      {carregando && <p>Carregando profissionais...</p>}
      {!carregando && erroLista && <ApiIndisponivel mensagem={erroLista} onTentarNovamente={carregar} />}
      {!carregando && !erroLista && profissionais.length === 0 && (
        <div className="card">
          <p>Nenhum profissional cadastrado ainda. Clique em “Novo profissional” para começar.</p>
        </div>
      )}
      {!carregando && !erroLista && profissionais.length > 0 && profissionaisVisiveis.length === 0 && (
        <div className="card estado-vazio">
          <p>Nenhum profissional encontrado para essa busca.</p>
        </div>
      )}
      {!carregando && !erroLista && profissionaisVisiveis.length > 0 && (
        <div className="card tabela-caixa">
          <table className="tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Situação</th>
                <th className="coluna-acoes">Ações</th>
              </tr>
            </thead>
            <tbody>
              {profissionaisVisiveis.map((profissional) => (
                <tr key={profissional.id} style={{ color: profissional.ativo ? undefined : '#6b7280' }}>
                  <td>{profissional.nome}</td>
                  <td>{profissional.ativo ? 'Ativo' : 'Inativo'}</td>
                  <td className="coluna-acoes">
                    <button
                      type="button"
                      className="btn btn-secundario btn-grande btn-acao-icone"
                      title="Editar profissional"
                      aria-label="Editar profissional"
                      onClick={() => abrirEdicao(profissional)}
                    >
                      <Icon name="edit" size={17} />
                    </button>
                    <button
                      type="button"
                      className={`btn btn-grande btn-acao-icone ${profissional.ativo ? 'btn-perigo' : 'btn-primario'}`}
                      title={profissional.ativo ? 'Desativar profissional' : 'Reativar profissional'}
                      aria-label={profissional.ativo ? 'Desativar profissional' : 'Reativar profissional'}
                      onClick={() => setAlteracaoPendente(profissional)}
                    >
                      <Icon name="power" size={17} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-perigo btn-grande btn-acao-icone"
                      title="Excluir profissional"
                      aria-label="Excluir profissional"
                      onClick={() => setExclusaoPendente(profissional)}
                    >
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
        open={alteracaoPendente !== null}
        title={alteracaoPendente?.ativo ? 'Desativar profissional' : 'Reativar profissional'}
        message={alteracaoPendente?.ativo
          ? `Deseja desativar "${alteracaoPendente.nome}"? O histórico de agendamentos será mantido.`
          : `Deseja reativar "${alteracaoPendente?.nome ?? ''}"?`}
        confirmLabel={alterandoEstado ? 'Salvando...' : alteracaoPendente?.ativo ? 'Desativar' : 'Reativar'}
        onConfirm={confirmarAlteracaoEstado}
        onCancel={() => !alterandoEstado && setAlteracaoPendente(null)}
      />

      <ConfirmDialog
        open={exclusaoPendente !== null}
        title="Excluir profissional"
        message={`Deseja realmente excluir "${exclusaoPendente?.nome ?? ''}"? Agendamentos concluídos, cancelados ou com falta serão preservados.`}
        confirmLabel={excluindo ? 'Excluindo...' : 'Excluir'}
        danger
        onConfirm={confirmarExclusao}
        onCancel={() => !excluindo && setExclusaoPendente(null)}
      />
    </section>
  )
}
