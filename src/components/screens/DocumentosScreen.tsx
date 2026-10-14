import { diagnosticarDocumento, duplicadoConfirmado } from '../../utils/diagnostico';
import React, { useState } from 'react';
import { useFiscal } from '../../context/FiscalContext';
import { formatarChaveAcesso, formatarCpfCnpj, formatarMoeda } from '../../utils/fiscalValidators';
import {
  Search,
  FileText,
  CheckCircle,
  Clock,
  Download,
  ArrowRight,
  HardDrive,
  ExternalLink,
  RefreshCw,
  Loader2
} from 'lucide-react';
import { useGoogleDrive } from '../../context/GoogleDriveContext';

interface DocumentosScreenProps {
  onAbrirConferencia: (docId: string) => void;
}

export const DocumentosScreen: React.FC<DocumentosScreenProps> = ({ onAbrirConferencia }) => {
  const { documentos } = useFiscal();
  const {
    user: googleUser,
    estruturaDrive,
    sincronizarDocumento,
    sincronizarTodos,
    isSincronizando,
  } = useGoogleDrive();
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS');
  const [filtroTipo, setFiltroTipo] = useState<string>('TODOS');
  const [filtroOperacao, setFiltroOperacao] = useState<string>('TODOS');

  const docsFiltrados = documentos.filter((doc) => {
    const textoMatch =
      busca.trim() === '' ||
      doc.numero.toLowerCase().includes(busca.toLowerCase()) ||
      (doc.chaveAcesso && doc.chaveAcesso.includes(busca)) ||
      doc.emitente.razaoSocial.toLowerCase().includes(busca.toLowerCase()) ||
      doc.emitente.cnpjCpf.includes(busca) ||
      doc.itens.some((i) => i.descricao.toLowerCase().includes(busca.toLowerCase()));

    const statusMatch = filtroStatus === 'TODOS' || doc.statusConferencia === filtroStatus;
    const tipoMatch = filtroTipo === 'TODOS' || doc.tipo === filtroTipo;
    const operacaoMatch = filtroOperacao === 'TODOS' || doc.operacao === filtroOperacao;

    return textoMatch && statusMatch && tipoMatch && operacaoMatch;
  });

  const exportarXml = (doc: any) => {
    if (!doc.metadadosCaptura?.conteudoXmlRaw) {
      alert('Este documento foi importado via Imagem/OCR e não possui o arquivo XML estruturado original.');
      return;
    }
    const blob = new Blob([doc.metadadosCaptura.conteudoXmlRaw], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NFe-${doc.chaveAcesso || doc.numero}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Documentos Fiscais</h2>
          <p className="text-xs text-slate-500 mt-1">
            Histórico completo, filtros por modelo, status de conferência e sincronização com Google Drive (F-NOTAS).
          </p>
        </div>

        {googleUser && estruturaDrive && (
          <div className="flex items-center gap-2">
            <a
              href={estruturaDrive.fNotasUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold shadow-xs transition"
              title="Abrir pasta F-NOTAS no Google Drive"
            >
              <HardDrive className="w-3.5 h-3.5 text-teal-600" />
              <span>Abrir F-NOTAS</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>

            <button
              type="button"
              onClick={() => sincronizarTodos()}
              disabled={isSincronizando}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-xs transition disabled:opacity-60"
              title="Enviar todos os documentos para a pasta F-NOTAS/IMAGENS e registrar na planilha"
            >
              {isSincronizando ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Sincronizando...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sincronizar com Drive</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="relative md:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por número, chave de 44 dígitos, emitente ou produto..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:bg-white focus:outline-none focus:border-teal-500"
            >
              <option value="TODOS">Todos os Status</option>
              <option value="PENDENTE">Apenas Pendentes de Conferência</option>
              <option value="CONFIRMADO">Apenas Confirmados (Lançados)</option>
              <option value="CANCELADO">Cancelados / Estornados</option>
              <option value="REJEITADO">Rejeitados</option>
            </select>
          </div>

          <div>
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:bg-white focus:outline-none focus:border-teal-500"
            >
              <option value="TODOS">Todos os Modelos</option>
              <option value="NFE">NF-e (Modelo 55)</option>
              <option value="NFCE">NFC-e (Modelo 65)</option>
              <option value="NFSE">NFS-e (Serviços)</option>
              <option value="CUPOM">Cupom SAT</option>
            </select>
          </div>
        </div>
      </div>

      {/* Lista de Documentos */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {docsFiltrados.length === 0 ? (
          <div className="py-16 text-center text-xs text-slate-500">
            <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-800">Nenhum documento encontrado</p>
            <p className="mt-1">Tente ajustar os filtros ou importar uma nova nota na aba Captura.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Documento</th>
                  <th className="py-3 px-4">Emitente / Fornecedor</th>
                  <th className="py-3 px-4">Emissão</th>
                  <th className="py-3 px-4">Itens</th>
                  <th className="py-3 px-4 text-right">Valor Total</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {docsFiltrados.map((doc) => (
                  <tr
                    key={doc.id}
                    className="hover:bg-slate-50/70 transition"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {doc.tipo} {doc.numero}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          (Série {doc.serie || '1'})
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                        {doc.chaveAcesso ? formatarChaveAcesso(doc.chaveAcesso).slice(0, 24) + '...' : 'Sem chave identificada'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 truncate max-w-xs">
                        {doc.emitente.razaoSocial}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        CNPJ: {formatarCpfCnpj(doc.emitente.cnpjCpf)}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {doc.dataEmissao}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600">
                      {doc.itens.length} produto(s)
                    </td>

                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 text-sm whitespace-nowrap">
                      {formatarMoeda(doc.totais.valorTotal)}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full ${
                          doc.statusConferencia === 'CONFIRMADO'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : doc.statusConferencia === 'CANCELADO'
                            ? 'bg-slate-100 text-slate-600 border border-slate-200'
                            : doc.statusConferencia === 'REJEITADO'
                            ? 'bg-rose-50 text-rose-800 border border-rose-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {doc.statusConferencia === 'CONFIRMADO' && <CheckCircle className="w-3 h-3 text-emerald-600" />}
                        {doc.statusConferencia === 'PENDENTE' && <Clock className="w-3 h-3 text-amber-600" />}
                        {doc.statusConferencia}
                      </span>
                      {(() => {
                        const dg = diagnosticarDocumento(doc, duplicadoConfirmado(doc, documentos));
                        const erroDrive = (doc as any).erroSincronizacao;
                        return (
                          <div className="mt-1 text-[10px] leading-tight text-slate-500 max-w-[180px] mx-auto">
                            {dg.motivoEstoque && <div>{dg.motivoEstoque}</div>}
                            {dg.erros.length > 0 && <div className="text-amber-700 font-semibold" title={dg.erros.map((e) => e.mensagem).join('\n')}>{dg.erros.length} ponto(s) a conferir</div>}
                            {erroDrive && <div className="text-rose-700 font-semibold" title={erroDrive}>Falha no Drive</div>}
                          </div>
                        );
                      })()}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => onAbrirConferencia(doc.id)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-teal-50 hover:bg-teal-600 hover:text-white text-teal-800 rounded-lg text-xs font-semibold transition"
                          title="Abrir conferência split-screen"
                        >
                          <span>Conferir</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>

                        {doc.driveSincronizado && doc.driveFileUrl ? (
                          <a
                            href={doc.driveFileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200/80 rounded-lg transition"
                            title="Abrir arquivo original em F-NOTAS/IMAGENS no Google Drive"
                          >
                            <HardDrive className="w-3.5 h-3.5" />
                          </a>
                        ) : googleUser ? (
                          <button
                            type="button"
                            onClick={() => sincronizarDocumento(doc)}
                            className="p-1.5 bg-slate-100 hover:bg-teal-50 text-slate-500 hover:text-teal-700 border border-slate-200 rounded-lg transition"
                            title="Salvar arquivo em F-NOTAS/IMAGENS e registrar na planilha"
                          >
                            <HardDrive className="w-3.5 h-3.5" />
                          </button>
                        ) : null}

                        {doc.metadadosCaptura?.conteudoXmlRaw && (
                          <button
                            type="button"
                            onClick={() => exportarXml(doc)}
                            className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition"
                            title="Baixar XML original"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
