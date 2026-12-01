import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../api.js'
import { useEmpresa } from '../../context/EmpresaContext.jsx'
import ApiIndisponivel from '../../components/ApiIndisponivel.jsx'
import Icon from '../../components/Icon.jsx'

export default function EmpresasPage() {
  const { empresa: atual, escolherEmpresa } = useEmpresa()
  const navigate = useNavigate()
  const [empresas, setEmpresas] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(null)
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
          <div className="selecao-boas-vindas">Bem-vindo de volta</div>
          <h1>Escolha a barbearia</h1>
          <p className="selecao-descricao">Selecione a empresa em que você vai trabalhar agora.</p>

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
                  <button type="button" className="empresa-card" onClick={() => escolher(empresa)}>
                    <span className="empresa-icone"><Icon name="store" size={22} /></span>
                    <span className="empresa-textos">
                      <strong>{empresa.nome}</strong>
                      <small>CNPJ: {empresa.cnpj}</small>
                      {atual?.id === empresa.id && <em>Empresa atual</em>}
                    </span>
                    <span className="empresa-entrar">Entrar <Icon name="arrowRight" size={17} /></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  )
}
