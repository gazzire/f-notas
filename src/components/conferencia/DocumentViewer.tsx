import React, { useState } from 'react';
import { DocumentoFiscal } from '../../types';
import { formatarChaveAcesso, formatarCpfCnpj, formatarMoeda } from '../../utils/fiscalValidators';
import { ZoomIn, ZoomOut, RotateCw, FileCode, Eye, Download } from 'lucide-react';

interface DocumentViewerProps {
  documento: DocumentoFiscal;
}

export const DocumentViewer: React.FC<DocumentViewerProps> = ({ documento }) => {
  const [zoom, setZoom] = useState(100);
  const [rotacao, setRotacao] = useState(0);
  const [abaVisualizacao, setAbaVisualizacao] = useState<'visual' | 'xml'>('visual');

  const previewUrl = documento.metadadosCaptura.previewUrl;
  const temImagem = !!previewUrl && (previewUrl.startsWith('data:image') || previewUrl.startsWith('http'));
  const rawXml = documento.metadadosCaptura.conteudoXmlRaw;

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 20, 200));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 20, 60));
  const handleGirar = () => setRotacao((prev) => (prev + 90) % 360);

  const baixarXmlOuDocumento = () => {
    if (rawXml) {
      const blob = new Blob([rawXml], { type: 'application/xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NFe-${documento.chaveAcesso || documento.numero}.xml`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      alert('Documento digital arquivado no sistema.');
    }
  };

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      {/* Header do Card Documento Original idêntico ao Figma */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-slate-900 text-sm tracking-tight">
            Documento original
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5 font-medium">
            {documento.metadadosCaptura.arquivoNome || 'nota_1847.jpg'} · 1 página
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-slate-400">
          <button
            type="button"
            onClick={handleZoomOut}
            title="Reduzir zoom"
            className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 transition"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-[11px] font-mono text-slate-400 px-1">{zoom}%</span>
          <button
            type="button"
            onClick={handleZoomIn}
            title="Aumentar zoom"
            className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 transition"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {temImagem && (
            <button
              type="button"
              onClick={handleGirar}
              title="Girar imagem"
              className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 transition"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={baixarXmlOuDocumento}
            title="Baixar arquivo original"
            className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 transition ml-1"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Área com Canvas Cinza Claro e Papel Branco Centralizado idêntico ao Figma */}
      <div className="flex-1 overflow-auto p-5 bg-slate-100/70 flex justify-center items-start min-h-[460px]">
        {abaVisualizacao === 'xml' && rawXml ? (
          <div className="w-full h-full font-mono text-xs bg-slate-900 p-4 rounded-xl text-emerald-300 leading-relaxed whitespace-pre overflow-auto">
            {rawXml}
          </div>
        ) : temImagem ? (
          <div
            className="transition-transform duration-200 origin-top shadow-md rounded-xl"
            style={{
              transform: `scale(${zoom / 100}) rotate(${rotacao}deg)`,
            }}
          >
            <img
              src={previewUrl}
              alt="Documento Fiscal Capturado"
              className="max-w-full h-auto rounded-xl border border-slate-200"
            />
          </div>
        ) : (
          /* Papel do Documento com Tipografia idêntica ao Figma */
          <div
            className="bg-white text-slate-900 rounded-xl p-6 shadow-xs w-full max-w-md font-sans border border-slate-200/80 transition-transform duration-200 origin-top"
            style={{
              transform: `scale(${zoom / 100})`,
            }}
          >
            {/* Cabeçalho Centralizado da Nota no Figma */}
            <div className="text-center pb-4 mb-4 border-b border-slate-200/80 space-y-0.5">
              <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-900">
                {documento.emitente.razaoSocial || 'DISTRIBUIDORA VILA NOVA'}
              </h4>
              <p className="text-[10px] text-slate-500">
                Documento auxiliar · representação de exemplo
              </p>
              <p className="text-[10px] text-slate-500 font-mono">
                CNPJ {formatarCpfCnpj(documento.emitente.cnpjCpf) || '12.345.678/0001-90'} · {documento.emitente.municipio || 'São Paulo'} / {documento.emitente.uf || 'SP'}
              </p>

              <div className="pt-2 text-left space-y-0.5 text-[11px] text-slate-700">
                <p className="font-bold text-slate-900">
                  NF-e Nº {documento.numero}
                </p>
                <p className="text-slate-500 text-[10px]">
                  Emissão: {documento.dataEmissao}
                </p>
              </div>

              <div className="pt-1.5 text-left text-[11px] text-slate-700 border-t border-slate-100">
                <span className="text-[10px] text-slate-400 font-semibold block">DESTINATÁRIO</span>
                <p className="font-semibold text-slate-900 text-xs">
                  {documento.destinatario.razaoSocial || 'Mercado Casa Aurora'}
                </p>
                <p className="text-[10px] text-slate-500 font-mono">
                  CNPJ {formatarCpfCnpj(documento.destinatario.cnpjCpf) || '98.765.432/0001-10'}
                </p>
              </div>
            </div>

            {/* Tabela de Produtos Compacta */}
            <div className="mb-4">
              <table className="w-full text-left text-[10px]">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase">
                    <th className="pb-1.5">DESCRIÇÃO</th>
                    <th className="pb-1.5 text-center">QTD</th>
                    <th className="pb-1.5 text-right">VALOR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {documento.itens.map((it, idx) => (
                    <tr key={idx}>
                      <td className="py-1.5 pr-2 truncate max-w-[170px]">
                        {it.descricao}
                      </td>
                      <td className="py-1.5 text-center whitespace-nowrap">
                        {it.quantidade} {it.unidade}
                      </td>
                      <td className="py-1.5 text-right font-bold text-slate-900 whitespace-nowrap">
                        {formatarMoeda(it.valorTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totais do Recibo */}
            <div className="pt-2 border-t border-slate-200 space-y-1 text-xs">
              <div className="flex justify-between text-slate-500 text-[11px]">
                <span>Soma dos produtos:</span>
                <span className="font-medium text-slate-800">{formatarMoeda(documento.totais.valorProdutos)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-100">
                <span>TOTAL DA NOTA:</span>
                <span className="text-sm font-extrabold text-slate-900">{formatarMoeda(documento.totais.valorTotal)}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Rodapé com botão para alternar código XML caso exista */}
      {rawXml && (
        <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Arquivo XML fiscal estruturado disponível</span>
          <button
            type="button"
            onClick={() => setAbaVisualizacao(abaVisualizacao === 'visual' ? 'xml' : 'visual')}
            className="text-teal-700 hover:underline font-semibold flex items-center gap-1"
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>{abaVisualizacao === 'visual' ? 'Ver Código XML' : 'Ver Espelho Visual'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
