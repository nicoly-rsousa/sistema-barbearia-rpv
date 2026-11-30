import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.js';

// Mhell: configura o Prisma 7 com o mesmo adapter MariaDB do serviço da aplicação.
const adapter = new PrismaMariaDb(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

// Mhell: mantém os dados de demonstração independentes para cada barbearia.
const EMPRESAS = [
  {
    nome: 'Barbearia Centro',
    cnpj: 'CENTRO00000023',
    profissionais: [
      { nome: 'Rafael Lima', ativo: true },
      { nome: 'Bruno Costa', ativo: true },
      { nome: 'Caio Mendes', ativo: true },
      { nome: 'André Souza', ativo: false },
    ],
    servicos: [
      { nome: 'Corte tradicional', preco: 45, duracaoMin: 30 },
      { nome: 'Barba', preco: 35, duracaoMin: 25 },
      { nome: 'Corte e barba', preco: 70, duracaoMin: 50 },
      { nome: 'Acabamento', preco: 20, duracaoMin: 15 },
    ],
    clientes: [
      { nome: 'Ana Martins', telefone: '11987650001' },
      { nome: 'Carlos Oliveira', telefone: '11987650002' },
      { nome: 'Daniel Santos', telefone: '11987650003' },
      { nome: 'Eduardo Lima', telefone: '11987650004' },
      { nome: 'Fernanda Souza', telefone: '11987650005' },
      { nome: 'Gabriel Costa', telefone: '11987650006' },
      { nome: 'Helena Rocha', telefone: '11987650007' },
      { nome: 'Igor Almeida', telefone: '11987650008' },
    ],
  },
  {
    nome: 'Barbearia Zona Sul',
    cnpj: 'ZONASUL00004567',
    profissionais: [
      { nome: 'Marcos Silva', ativo: true },
      { nome: 'Pedro Alves', ativo: true },
    ],
    servicos: [
      { nome: 'Corte tradicional', preco: 50, duracaoMin: 30 },
      { nome: 'Barba', preco: 40, duracaoMin: 25 },
      { nome: 'Corte e barba', preco: 80, duracaoMin: 50 },
      { nome: 'Acabamento', preco: 25, duracaoMin: 15 },
    ],
    clientes: [
      { nome: 'João Pereira', telefone: '11976540001' },
      { nome: 'Larissa Gomes', telefone: '11976540002' },
      { nome: 'Mateus Ribeiro', telefone: '11976540003' },
      { nome: 'Natália Ferreira', telefone: '11976540004' },
      { nome: 'Otávio Barros', telefone: '11976540005' },
      { nome: 'Paula Nunes', telefone: '11976540006' },
      { nome: 'Rogério Carvalho', telefone: '11976540007' },
      { nome: 'Sofia Teixeira', telefone: '11976540008' },
    ],
  },
];

// Mhell: cria atendimentos com duração e preço copiado do serviço no momento do agendamento.
async function criarAgendamento(
  empresaId: number,
  clienteId: number,
  profissionalId: number,
  servico: { id: number; preco: number; duracaoMin: number },
  status: 'AGENDADO' | 'CONCLUIDO' | 'CANCELADO' | 'FALTOU',
  dias: number,
  hora: number,
) {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() + dias);
  inicio.setHours(hora, 0, 0, 0);
  const fim = new Date(inicio.getTime() + servico.duracaoMin * 60_000);

  await prisma.agendamento.create({
    data: {
      inicio,
      fim,
      status,
      empresaId,
      clienteId,
      profissionalId,
      servicos: {
        create: { servicoId: servico.id, precoCobrado: servico.preco },
      },
    },
  });
}

// Mhell: apaga os dados dependentes primeiro e recria as duas empresas com histórico de exemplo.
async function main() {
  await prisma.agendamentoServico.deleteMany();
  await prisma.agendamento.deleteMany();
  await prisma.cliente.deleteMany();
  await prisma.profissional.deleteMany();
  await prisma.servico.deleteMany();
  await prisma.empresa.deleteMany();

  for (const dados of EMPRESAS) {
    const empresa = await prisma.empresa.create({
      data: { nome: dados.nome, cnpj: dados.cnpj },
    });
    const profissionais = [];
    for (const dadosProfissional of dados.profissionais) {
      profissionais.push(
        await prisma.profissional.create({
          data: { ...dadosProfissional, empresaId: empresa.id },
        }),
      );
    }
    const servicos = [];
    for (const dadosServico of dados.servicos) {
      servicos.push(
        await prisma.servico.create({
          data: { ...dadosServico, empresaId: empresa.id },
        }),
      );
    }
    const clientes = [];
    for (const dadosCliente of dados.clientes) {
      clientes.push(
        await prisma.cliente.create({
          data: { ...dadosCliente, empresaId: empresa.id },
        }),
      );
    }

    await criarAgendamento(empresa.id, clientes[0].id, profissionais[0].id, servicos[0], 'AGENDADO', 1, 10);
    await criarAgendamento(empresa.id, clientes[1].id, profissionais[1 % profissionais.length].id, servicos[1], 'AGENDADO', 3, 11);
    await criarAgendamento(empresa.id, clientes[2].id, profissionais[0].id, servicos[2], 'AGENDADO', -1, 10);
    await criarAgendamento(empresa.id, clientes[3].id, profissionais[1 % profissionais.length].id, servicos[3], 'AGENDADO', -2, 11);
    const profissionalHistorico = profissionais.find((profissional) => !profissional.ativo) ?? profissionais[0];
    await criarAgendamento(empresa.id, clientes[4].id, profissionalHistorico.id, servicos[0], 'CONCLUIDO', -5, 10);
    await criarAgendamento(empresa.id, clientes[5].id, profissionais[0].id, servicos[1], 'CANCELADO', -4, 11);
    await criarAgendamento(empresa.id, clientes[6].id, profissionais[0].id, servicos[2], 'FALTOU', -3, 12);
  }
}

// Mhell: informa falhas do seed e encerra a conexão mesmo quando a carga dá erro.
await main()
  .catch((erro: unknown) => {
    console.error('Falha ao carregar os dados de demonstração:', erro);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
