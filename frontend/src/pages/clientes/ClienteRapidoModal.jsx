import { useEffect, useRef, useState } from 'react'
import { api } from '../../api.js'
import { useToast } from '../../components/ToastProvider.jsx'

// Mhell: modal compacto para cadastrar um cliente durante o atendimento telefônico.
export default function ClienteRapidoModal({ open, onClose, onCreated }) {
  const toast = useToast()
  const nomeRef = useRef(null)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Mhell: limpa os campos ao abrir e coloca o cursor diretamente no nome.
  useEffect(() => {
    if (!open) return
    setNome('')
    setTelefone('')
    const temporizador = setTimeout(() => nomeRef.current?.focus(), 0)
    return () => clearTimeout(temporizador)
  }, [open])

  // Mhell: valida e cria o cliente, devolvendo-o ao agendamento que abriu o modal.
  async function salvar(evento) {
    evento.preventDefault()
    const nomeLimpo = nome.trim()
    const telefoneLimpo = telefone.replace(/\D/g, '')
    if (!nomeLimpo) {
      toast.error('Informe o nome do cliente')
      return
    }
    if (!/^\d{10,11}$/.test(telefoneLimpo)) {
      toast.error('Telefone deve ter DDD + Número, só dígitos (10 ou 11)')
      return
    }

    setSalvando(true)
    try {
      const cliente = await api.post('/clientes', { nome: nomeLimpo, telefone: telefoneLimpo })
      toast.success('Cliente cadastrado com sucesso')
      onCreated(cliente)
      onClose()
    } catch (erro) {
      toast.error(erro.message)
    } finally {
      setSalvando(false)
    }
  }

  if (!open) return null

  return (
    <div className="dialogo-fundo" onClick={() => !salvando && onClose()}>
      <div
        className="dialogo"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cliente-rapido-titulo"
        onClick={(evento) => evento.stopPropagation()}
      >
        <form className="formulario" onSubmit={salvar} noValidate>
          <h2 id="cliente-rapido-titulo">Cadastro rápido de cliente</h2>
          <div className="campo">
            <label htmlFor="cliente-rapido-nome">Nome</label>
            <input
              ref={nomeRef}
              id="cliente-rapido-nome"
              type="text"
              value={nome}
              onChange={(evento) => setNome(evento.target.value)}
              disabled={salvando}
              autoComplete="name"
            />
          </div>
          <div className="campo">
            <label htmlFor="cliente-rapido-telefone">Telefone (DDD + número)</label>
            <input
              id="cliente-rapido-telefone"
              type="tel"
              inputMode="numeric"
              maxLength={11}
              placeholder="Ex.: 11987654321"
              value={telefone}
              onChange={(evento) => setTelefone(evento.target.value.replace(/\D/g, '').slice(0, 11))}
              disabled={salvando}
              autoComplete="tel"
            />
          </div>
          <div className="formulario-acoes">
            <button type="button" className="btn btn-secundario btn-grande" onClick={onClose} disabled={salvando}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primario btn-grande" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Salvar cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
