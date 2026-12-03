import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../api.js'
import { useEmpresa } from '../../context/EmpresaContext.jsx'
import { useToast } from '../../components/ToastProvider.jsx'
import ApiIndisponivel from '../../components/ApiIndisponivel.jsx'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import Icon from '../../components/Icon.jsx'

const FORM_VAZIO = { nome: '', cnpj: '', telefone: '' }

export default function EmpresasPage() {
  const { empresa: atual, escolherEmpresa, limpar } = useEmpresa()
  const navigate = useNavigate()
  const toast = useToast()
  const [empresas, setEmpresas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)
  const [formAberto, setFormAberto] = useState(false)
  const [form, setForm] = useState(FORM_VAZIO)
  const [salvando, setSalvando] = useState(false)
  const [erroForm, setErroForm] = useState(null)
  const [paraExcluir, setParaExcluir] = useState(null)
  const [excluindo, setExcluindo] = useState(false)
  const ultimaBusca = useRef(0)

  const carregar = useCallback(async () => {
    const busca = ++ultimaBusca.current
    setCarregando(true)
    setErro(null)
    try {
      const dados = await api.get('/empresas')
      if (busca === ultimaBusca.current) setEmpresas(Array.isArray(dados) ? dados : [])
    } catch (error) {
      if (busca === ultimaBusca.current) setErro(error.message)
    } finally {
      if (busca === ultimaBusca.current) setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregar()
    return () => {
      ultimaBusca.current++
    }
  }, [carregar])

  function escolher(empresa) {
    escolherEmpresa(empresa)
    navigate('/')
  }

  function abrirCadastro() {
    setForm(FORM_VAZIO)
    setErroForm(null)
    setFormAberto(true)
  }

  function fecharCadastro() {
    if (salvando) return
    setFormAberto(false)
    setErroForm(null)
  }

  function alterarCampo(campo, valor) {
    setForm((atual) => ({ ...atual, [campo]: valor }))
  }

  async function salvarEmpresa(evento) {
    evento.preventDefault()
    const nome = form.nome.trim()
    const cnpj = form.cnpj.trim().replace(/[./-]/g, '').toUpperCase()
    const telefone = form.telefone.trim()

    if (!nome) {
      setErroForm('Informe o nome da empresa')
      return
    }
    if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj)) {
      setErroForm('Informe um CNPJ com 14 caracteres; pontos, barras e hífen são opcionais')
      return
    }

    setSalvando(true)
    setErroForm(null)
    try {
      await api.post('/empresas', { nome, cnpj, telefone: telefone || undefined })
      toast.success('Empresa cadastrada com sucesso')
      setFormAberto(false)
      setForm(FORM_VAZIO)
      await carregar()
    } catch (error) {
      setErroForm(error.message)
    } finally {
      setSalvando(false)
    }
  }

  async function confirmarExclusao() {
    if (!paraExcluir || excluindo) return
    setExcluindo(true)
    try {
      await api.delete(`/empresas/${paraExcluir.id}`)
      if (atual?.id === paraExcluir.id) limpar()
      setParaExcluir(null)
      toast.success('Empresa excluída com sucesso')
      await carregar()
    } catch (error) {
      toast.error(error.message)
      setParaExcluir(null)
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <main className="selecao-pagina">
      <aside className="selecao-marca">
        <div className="marca-principal">
          <span className="marca-icone"><Icon name="scissors" size={22} /></span>
          <span>Barbearia</span>
        </div>
        <div className="selecao-manifesto">
          <p>Cada corte,<br />no horário certo.</p>
          <span>Agenda, clientes e profissionais em um só lugar.</span>
        </div>
        <small>© 2026 Barbearia</small>
      </aside>

      <section className="selecao-conteudo">
        <div className="selecao-formulario">
          <div className="selecao-cabecalho">
            <div className="selecao-boas-vindas">Bem-vindo de volta</div>
            <h1>Escolha a barbearia</h1>
          </div>
          <p className="selecao-descricao">Selecione a empresa em que você vai trabalhar agora.</p>

          {formAberto && (
            <form className="card formulario" onSubmit={salvarEmpresa} noValidate>
              <h2>Nova empresa</h2>
              <div className="campo">
                <label htmlFor="empresa-nome">Nome da empresa</label>
                <input
                  id="empresa-nome"
                  type="text"
                  value={form.nome}
                  onChange={(evento) => alterarCampo('nome', evento.target.value)}
                  disabled={salvando}
                  autoFocus
                />
              </div>
              <div className="campos-linha">
                <div className="campo">
                  <label htmlFor="empresa-cnpj">CNPJ</label>
                  <input
                    id="empresa-cnpj"
                    type="text"
                    inputMode="text"
                    placeholder="00.000.000/0000-00"
                    value={form.cnpj}
                    onChange={(evento) => alterarCampo('cnpj', evento.target.value)}
                    disabled={salvando}
                  />
                </div>
                <div className="campo">
                  <label htmlFor="empresa-telefone">Telefone (opcional)</label>
                  <input
                    id="empresa-telefone"
                    type="tel"
                    value={form.telefone}
                    onChange={(evento) => alterarCampo('telefone', evento.target.value)}
                    disabled={salvando}
                  />
                </div>
              </div>
              {erroForm && <p className="mensagem-erro" role="alert">{erroForm}</p>}
              <div className="formulario-acoes">
                <button type="button" className="btn btn-secundario btn-grande" onClick={fecharCadastro} disabled={salvando}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primario btn-grande" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Cadastrar empresa'}
                </button>
              </div>
            </form>
          )}

          {carregando && <p className="estado-carregando">Carregando empresas...</p>}
          {!carregando && erro && <ApiIndisponivel mensagem={erro} onTentarNovamente={carregar} />}
          {!carregando && !erro && empresas.length === 0 && (
            <div className="card estado-vazio">
              <p>Nenhuma empresa ativa encontrada.</p>
            </div>
          )}

          {!carregando && !erro && empresas.length > 0 && (
            <ul className="empresas-lista moderna">
              {empresas.map((empresa) => (
                <li key={empresa.id}>
                  <div className="empresa-card">
                    <button type="button" className="empresa-card-selecao" onClick={() => escolher(empresa)}>
                      <span className="empresa-icone"><Icon name="store" size={22} /></span>
                      <span className="empresa-textos">
                        <strong>{empresa.nome}</strong>
                        <small>CNPJ: {empresa.cnpj}</small>
                        {atual?.id === empresa.id && <em>Empresa atual</em>}
                      </span>
                      <span className="empresa-entrar">Entrar <Icon name="arrowRight" size={17} /></span>
                    </button>
                    <button
                      type="button"
                      className="empresa-card-excluir"
                      title={`Excluir ${empresa.nome}`}
                      aria-label={`Excluir ${empresa.nome}`}
                      onClick={() => setParaExcluir(empresa)}
                    >
                      <Icon name="trash" size={18} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="selecao-acoes-rodape">
            <button type="button" className="btn btn-primario btn-grande" onClick={abrirCadastro}>
              <Icon name="plus" size={17} />
              Nova empresa
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={paraExcluir !== null}
        title="Excluir empresa"
        message={`Deseja realmente excluir a empresa "${paraExcluir?.nome ?? ''}"? Ela será desativada e deixará de aparecer na seleção, mas o histórico será preservado.`}
        confirmLabel={excluindo ? 'Excluindo...' : 'Excluir'}
        danger
        onConfirm={confirmarExclusao}
        onCancel={() => !excluindo && setParaExcluir(null)}
      />
    </main>
  )
}
