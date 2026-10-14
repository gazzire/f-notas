import { LimpezaSection } from '../configuracoes/LimpezaSection';
import React, { useState } from 'react';
import { useFiscal } from '../../context/FiscalContext';
import { formatarCpfCnpj, formatarMoeda } from '../../utils/fiscalValidators';
import {
  Building2,
  ShieldAlert,
  FileSpreadsheet,
  Download,
  Users,
  Lock,
  RefreshCw,
  Search,
  CheckCircle,
  HardDrive,
  Folder,
  FileText,
  ExternalLink,
  Loader2,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { useGoogleDrive } from '../../context/GoogleDriveContext';
import { GoogleSignInButton } from '../common/GoogleSignInButton';
import { IaConfigSection } from '../configuracoes/IaConfigSection';

export const ConfiguracoesScreen: React.FC = () => {
  const {
    empresa,
    setEmpresa,
    usuarioAtual,
    setUsuarioAtual,
    logsAuditoria,
    documentos,
    produtos,
    titulosFinanceiros,
    resetarDadosDemo,
    registrarLog,
  } = useFiscal();

  const [buscaLogs, setBuscaLogs] = useState('');
  const [salvoSucesso, setSalvoSucesso] = useState(false);

  const logsFiltrados = logsAuditoria.filter(
    (l) =>
      buscaLogs.trim() === '' ||
      l.acao.toLowerCase().includes(buscaLogs.toLowerCase()) ||
      l.detalhes.toLowerCase().includes(buscaLogs.toLowerCase()) ||
      l.usuario.toLowerCase().includes(buscaLogs.toLowerCase())
  );

  const handleSalvarEmpresa = (e: React.FormEvent) => {
    e.preventDefault();
    setSalvoSucesso(true);
    registrarLog('CONFIGURACAO_ATUALIZADA', 'CONFIGURACAO', 'empresa', 'Dados da empresa e parâmetros fiscais atualizados.');
    setTimeout(() => setSalvoSucesso(false), 3000);
  };

  const exportarLivroEntradasCsv = () => {
    const compras = documentos.filter((d) => d.statusConferencia === 'CONFIRMADO' && d.operacao === 'COMPRA');
    const cabecalho = 'DATA_EMISSAO,MODELO,SERIE,NUMERO,CHAVE_ACESSO,CNPJ_EMITENTE,RAZAO_SOCIAL,VALOR_TOTAL,VALOR_PRODUTOS,FRETE,DESCONTO\n';
    const linhas = compras
      .map(
        (c) =>
          `"${c.dataEmissao}","${c.tipo}","${c.serie}","${c.numero}","${c.chaveAcesso || ''}","${c.emitente.cnpjCpf}","${c.emitente.razaoSocial}",${c.totais.valorTotal.toFixed(2)},${c.totais.valorProdutos.toFixed(2)},${(c.totais.valorFrete || 0).toFixed(2)},${(c.totais.valorDesconto || 0).toFixed(2)}`
      )
      .join('\n');

    baixarArquivoCsv(cabecalho + linhas, `Livro_Registro_Entradas_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const exportarInventarioEstoqueCsv = () => {
    const cabecalho = 'CODIGO,DESCRICAO,NCM,UNIDADE,SALDO_ATUAL,ESTOQUE_MINIMO,CUSTO_MEDIO_UNITARIO,VALOR_TOTAL_ESTOQUE\n';
    const linhas = produtos
      .map(
        (p) =>
          `"${p.codigo}","${p.nome}","${p.ncmPadrao || ''}","${p.unidade}",${p.estoqueAtual},${p.estoqueMinimo},${p.custoMedio.toFixed(2)},${(p.estoqueAtual * p.custoMedio).toFixed(2)}`
      )
      .join('\n');

    baixarArquivoCsv(cabecalho + linhas, `Inventario_Estoque_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const exportarRelatorioFinanceiroCsv = () => {
    const cabecalho = 'TIPO,PESSOA,CNPJ_CPF,PARCELA,VENCIMENTO,LIQUIDACAO,VALOR,STATUS,FORMA_PAGAMENTO,HISTORICO\n';
    const linhas = titulosFinanceiros
      .map(
        (t) =>
          `"${t.tipo}","${t.pessoa}","${t.cnpjCpf}","${t.parcelaNumero}/${t.totalParcelas}","${t.dataVencimento}","${t.dataLiquidacao || ''}",${t.valor.toFixed(2)},"${t.status}","${t.formaPagamento}","${t.historico}"`
      )
      .join('\n');

    baixarArquivoCsv(cabecalho + linhas, `Relatorio_Contas_Pagar_Receber_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const exportarLogsAuditoriaCsv = () => {
    const cabecalho = 'TIMESTAMP,USUARIO,PERFIL,ACAO,ENTIDADE,ID_ENTIDADE,DETALHES,IP_ORIGEM\n';
    const linhas = logsAuditoria
      .map(
        (l) =>
          `"${l.timestamp}","${l.usuario}","${l.perfil}","${l.acao}","${l.entidade}","${l.entidadeId}","${l.detalhes.replace(/"/g, '""')}","${l.ipOrigem}"`
      )
      .join('\n');

    baixarArquivoCsv(cabecalho + linhas, `Log_Auditoria_Imutavel_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const baixarArquivoCsv = (conteudo: string, nomeArquivo: string) => {
    const blob = new Blob(['\uFEFF' + conteudo], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomeArquivo;
    a.click();
    URL.revokeObjectURL(url);
  };

  const {
    user: googleUser,
    estruturaDrive,
    isSincronizando,
    isConfigurandoDrive,
    sincronizarTodos,
  } = useGoogleDrive();

  const docsSincronizadosCount = documentos.filter((d) => d.driveSincronizado).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Configurações e Integrações</h2>
        <p className="text-xs text-slate-500 mt-1">
          Parâmetros da empresa, integração com Google Drive (F-NOTAS), trilha de auditoria e exportações contábeis.
        </p>
      </div>

      {/* SEÇÃO PRINCIPAL: INTEGRAÇÃO GOOGLE DRIVE & GOOGLE SHEETS (F-NOTAS) */}
      <div className="bg-gradient-to-br from-white to-teal-50/40 border border-teal-200/90 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-teal-100">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-teal-600 text-white shadow-xs shrink-0">
              <HardDrive className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-base">
                  Google Drive & Google Sheets (Estrutura F-NOTAS)
                </h3>
                {googleUser && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3 h-3" /> Ativo
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Criação automática da pasta <strong>F-NOTAS</strong> no seu Google Drive com subpastas <strong>IMAGENS</strong> (fotos originais), <strong>PLANILHAS</strong> (Documentos e Estoque) e <strong>LIXEIRA</strong> (itens apagados).
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <GoogleSignInButton />
          </div>
        </div>

        {/* Detalhes da Estrutura Criada */}
        {googleUser && estruturaDrive ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {/* Pasta 1: F-NOTAS */}
              <div className="p-3.5 bg-white border border-teal-200/70 rounded-xl flex flex-col justify-between shadow-2xs hover:border-teal-400 transition">
                <div>
                  <div className="flex items-center justify-between text-teal-700">
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Folder className="w-4 h-4 text-teal-600" />
                      <span>F-NOTAS (Raiz)</span>
                    </div>
                    <span className="text-[10px] bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded font-mono font-medium">Pasta Raiz</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Diretório central no seu Google Drive pessoal.
                  </p>
                </div>
                <a
                  href={estruturaDrive.fNotasUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex items-center justify-between text-[11px] font-semibold text-teal-700 hover:text-teal-900 pt-2 border-t border-slate-100"
                >
                  <span>Abrir no Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Pasta 2: IMAGENS */}
              <div className="p-3.5 bg-white border border-teal-200/70 rounded-xl flex flex-col justify-between shadow-2xs hover:border-teal-400 transition">
                <div>
                  <div className="flex items-center justify-between text-teal-700">
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <Folder className="w-4 h-4 text-teal-600" />
                      <span>IMAGENS</span>
                    </div>
                    <span className="text-[10px] bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded font-mono font-medium">Subpasta</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Armazena as fotos, digitalizações e arquivos originais de cada nota fiscal.
                  </p>
                </div>
                <a
                  href={estruturaDrive.imagensUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex items-center justify-between text-[11px] font-semibold text-teal-700 hover:text-teal-900 pt-2 border-t border-slate-100"
                >
                  <span>Abrir no Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Pasta 3: PLANILHAS */}
              <div className="p-3.5 bg-white border border-teal-200/70 rounded-xl flex flex-col justify-between shadow-2xs hover:border-teal-400 transition">
                <div>
                  <div className="flex items-center justify-between text-teal-700">
                    <div className="flex items-center gap-1.5 font-bold text-xs">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      <span>PLANILHAS</span>
                    </div>
                    <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-mono font-medium">Google Sheets</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Planilha mestra contendo todos os dados extraídos, conferidos e auditáveis.
                  </p>
                </div>
                <a
                  href={estruturaDrive.planilhaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex items-center justify-between text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 pt-2 border-t border-slate-100"
                >
                  <span>Abrir Planilha no Sheets</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Pasta 4: LIXEIRA */}
              <div className="p-3.5 bg-white border border-rose-200/70 rounded-xl flex flex-col justify-between shadow-2xs hover:border-rose-400 transition">
                <div>
                  <div className="flex items-center gap-1.5 font-bold text-xs text-rose-700">
                    <Trash2 className="w-4 h-4" />
                    <span>LIXEIRA</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Fotos e cópias de segurança apagadas pelo app, até a exclusão definitiva.
                  </p>
                </div>
                {estruturaDrive.lixeiraUrl ? (
                  <a href={estruturaDrive.lixeiraUrl} target="_blank" rel="noopener noreferrer"
                    className="mt-3 flex items-center justify-between text-[11px] font-semibold text-rose-700 hover:text-rose-900 pt-2 border-t border-slate-100">
                    <span>Abrir no Drive</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : <span className="mt-3 pt-2 border-t border-slate-100 text-[11px] text-slate-400">Criada na próxima conexão</span>}
              </div>
            </div>

            {/* Painel de Sincronização em Lote */}
            <div className="bg-white/80 border border-slate-200/90 rounded-xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="text-xs">
                <span className="text-slate-600 font-medium">Status de Arquivamento: </span>
                <span className="font-bold text-slate-900">
                  {docsSincronizadosCount} de {documentos.length} notas sincronizadas com o Drive
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Cada nova nota cadastrada ou confirmada tem seu arquivo enviado para IMAGENS e uma nova linha gerada na planilha.
                </p>
              </div>

              <button
                type="button"
                onClick={() => sincronizarTodos()}
                disabled={isSincronizando}
                className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 disabled:opacity-60 text-white rounded-xl text-xs font-semibold shadow-xs transition shrink-0"
              >
                {isSincronizando ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Sincronizando...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sincronizar Todas as Notas Agora</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 bg-white/70 border border-slate-200/80 rounded-xl text-xs text-slate-600 flex items-center justify-between gap-4">
            <p>
              Conecte sua conta do Google para criar automaticamente a pasta <strong>F-NOTAS</strong>, as pastas <strong>IMAGENS</strong> e <strong>PLANILHAS</strong>, e manter todos os seus documentos fiscais salvos com total segurança no seu próprio Google Drive.
            </p>
          </div>
        )}
      </div>

      <IaConfigSection />
      <LimpezaSection />

      {/* Grid de Seções */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Formulário de Dados da Empresa */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Building2 className="w-5 h-5 text-teal-700" />
            <h3 className="font-bold text-slate-900 text-base">Identificação da Empresa & Parâmetros Fiscais</h3>
          </div>

          <form onSubmit={handleSalvarEmpresa} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-600 font-medium">Razão Social *</label>
                <input
                  type="text"
                  required
                  value={empresa.razaoSocial}
                  onChange={(e) => setEmpresa({ ...empresa, razaoSocial: e.target.value })}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="text-slate-600 font-medium">Nome Fantasia</label>
                <input
                  type="text"
                  value={empresa.nomeFantasia}
                  onChange={(e) => setEmpresa({ ...empresa, nomeFantasia: e.target.value })}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-slate-600 font-medium">CNPJ *</label>
                <input
                  type="text"
                  required
                  value={empresa.cnpj}
                  onChange={(e) => setEmpresa({ ...empresa, cnpj: e.target.value })}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="text-slate-600 font-medium">Inscrição Estadual (IE)</label>
                <input
                  type="text"
                  value={empresa.inscricaoEstadual}
                  onChange={(e) => setEmpresa({ ...empresa, inscricaoEstadual: e.target.value })}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="text-slate-600 font-medium">Regime Tributário</label>
                <select
                  value={empresa.regimeTributario}
                  onChange={(e) => setEmpresa({ ...empresa, regimeTributario: e.target.value as any })}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:border-teal-500"
                >
                  <option value="SIMPLES_NACIONAL">Simples Nacional</option>
                  <option value="MEI">MEI (Microempreendedor Individual)</option>
                  <option value="LUCRO_PRESUMIDO">Lucro Presumido</option>
                  <option value="LUCRO_REAL">Lucro Real</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <label className="text-slate-600 font-medium">Município</label>
                <input
                  type="text"
                  value={empresa.cidade}
                  onChange={(e) => setEmpresa({ ...empresa, cidade: e.target.value })}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="text-slate-600 font-medium">UF</label>
                <input
                  type="text"
                  maxLength={2}
                  value={empresa.uf}
                  onChange={(e) => setEmpresa({ ...empresa, uf: e.target.value.toUpperCase() })}
                  className="w-full mt-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            {/* Parâmetros de Segurança Fiscal */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
              <span className="font-bold text-slate-900 block">Travas e Políticas de Confiabilidade:</span>

              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={empresa.bloquearSemConferencia}
                  onChange={(e) => setEmpresa({ ...empresa, bloquearSemConferencia: e.target.checked })}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>Exigir conferência e validação obrigatória antes de qualquer lançamento no estoque/financeiro</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={empresa.exigirChaveValida}
                  onChange={(e) => setEmpresa({ ...empresa, exigirChaveValida: e.target.checked })}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>Validar dígito verificador da chave de 44 dígitos no módulo 11 da SEFAZ</span>
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-semibold shadow-xs transition"
              >
                Salvar Alterações
              </button>
            </div>
          </form>
        </div>

        {/* Painel do Usuário Atual & LGPD */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Users className="w-5 h-5 text-teal-700" />
              <h3 className="font-bold text-slate-900 text-sm">Sessão & Perfil de Acesso</h3>
            </div>

            <div className="text-xs space-y-2">
              <div>
                <span className="text-slate-500 block">Usuário Autenticado:</span>
                <span className="font-bold text-slate-900 text-sm">{usuarioAtual.nome}</span>
              </div>
              <div>
                <span className="text-slate-500 block">E-mail:</span>
                <span className="text-slate-700">{usuarioAtual.email}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Perfil de Segurança:</span>
                <select
                  value={usuarioAtual.perfil}
                  onChange={(e) => setUsuarioAtual({ ...usuarioAtual, perfil: e.target.value as any })}
                  className="mt-1 w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-900"
                >
                  <option value="ADMIN">ADMINISTRADOR (Total Acesso)</option>
                  <option value="CONFERENTE">CONFERENTE (Validação e Estoque)</option>
                  <option value="FINANCEIRO">FINANCEIRO (Liquidação e Contas)</option>
                  <option value="OPERADOR">OPERADOR (Somente Leitura)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Lock className="w-5 h-5 text-teal-700" />
              <h3 className="font-bold text-slate-900 text-sm">Privacidade & LGPD</h3>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              O sistema adota o princípio de <strong>minimização de dados</strong>: apenas dados fiscais estritamente necessários para a apuração mercantil são processados.
            </p>

          </div>
        </div>
      </div>

      {/* SEÇÃO DE EXPORTAÇÃO DE RELATÓRIOS OFICIAIS */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-teal-700" />
            <h3 className="font-bold text-slate-900 text-base">Exportação de Relatórios Fiscais e Contábeis</h3>
          </div>
          <span className="text-xs text-slate-500">Conforme normas contábeis brasileiras</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
            <div>
              <h4 className="font-bold text-slate-900 text-xs">Livro Registro de Entradas</h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Todas as NF-e de compra com CFOP, fornecedor, chave e valores fiscais.
              </p>
            </div>
            <button
              onClick={exportarLivroEntradasCsv}
              className="mt-4 flex items-center justify-center gap-1.5 py-2 px-3 bg-teal-50 hover:bg-teal-600 text-teal-800 hover:text-white rounded-lg text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar (.CSV)</span>
            </button>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
            <div>
              <h4 className="font-bold text-slate-900 text-xs">Inventário Físico & Financeiro</h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Posição do estoque, código NCM, custo médio e valor patrimonial.
              </p>
            </div>
            <button
              onClick={exportarInventarioEstoqueCsv}
              className="mt-4 flex items-center justify-center gap-1.5 py-2 px-3 bg-teal-50 hover:bg-teal-600 text-teal-800 hover:text-white rounded-lg text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar (.CSV)</span>
            </button>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
            <div>
              <h4 className="font-bold text-slate-900 text-xs">Razão Contas a Pagar / Receber</h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Cronograma de liquidação de duplicatas, parcelas e fluxo de caixa.
              </p>
            </div>
            <button
              onClick={exportarRelatorioFinanceiroCsv}
              className="mt-4 flex items-center justify-center gap-1.5 py-2 px-3 bg-teal-50 hover:bg-teal-600 text-teal-800 hover:text-white rounded-lg text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar (.CSV)</span>
            </button>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col justify-between">
            <div>
              <h4 className="font-bold text-slate-900 text-xs">Trilha de Auditoria Imutável</h4>
              <p className="text-[11px] text-slate-500 mt-1">
                Exportação de todas as operações realizadas com timestamp e usuário.
              </p>
            </div>
            <button
              onClick={exportarLogsAuditoriaCsv}
              className="mt-4 flex items-center justify-center gap-1.5 py-2 px-3 bg-teal-50 hover:bg-teal-600 text-teal-800 hover:text-white rounded-lg text-xs font-semibold transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar (.CSV)</span>
            </button>
          </div>
        </div>
      </div>

      {/* TRILHA DE AUDITORIA */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-teal-700" />
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Trilha de Auditoria Imutável (Audit Trail)</h3>
              <p className="text-[10px] text-slate-500">
                Cada ação, captura, conferência ou liquidação é registrada de forma indelével.
              </p>
            </div>
          </div>

          <div className="relative max-w-xs w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={buscaLogs}
              onChange={(e) => setBuscaLogs(e.target.value)}
              placeholder="Filtrar logs..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-teal-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase text-[10px] tracking-wider sticky top-0">
              <tr>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Usuário</th>
                <th className="py-2.5 px-4">Ação</th>
                <th className="py-2.5 px-4">Entidade</th>
                <th className="py-2.5 px-4">Detalhes da Operação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {logsFiltrados.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-4 text-slate-500 whitespace-nowrap">
                    {log.timestamp.replace('T', ' ').slice(0, 19)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-800 font-sans font-medium whitespace-nowrap">
                    {log.usuario} ({log.perfil})
                  </td>
                  <td className="py-2.5 px-4">
                    <span className="text-teal-700 font-bold">{log.acao}</span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-500">
                    {log.entidade} #{log.entidadeId.slice(-6)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 font-sans text-xs">
                    {log.detalhes}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
