import { processarDocumentoIA } from '../../services/geminiClient';
import React, { useState, useRef } from 'react';
import { useFiscal } from '../../context/FiscalContext';
import { useToast } from '../../context/ToastContext';
import { parseXmlFiscal } from '../../utils/xmlParser';
import { QrCodeScannerModal } from '../captura/QrCodeScannerModal';
import { EXEMPLOS_DEMO } from '../../data/mockInitialData';
import {
  Camera,
  Image,
  FileText,
  FileCode2,
  QrCode,
  Sparkles,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  HardDrive,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import { useGoogleDrive } from '../../context/GoogleDriveContext';

interface CapturaScreenProps {
  onIrParaConferencia: (docId: string) => void;
  onIrParaGestao?: () => void;
}

interface FotoItem {
  id: string;
  url: string;
  file: File;
  nome: string;
}

export const CapturaScreen: React.FC<CapturaScreenProps> = ({
  onIrParaConferencia,
  onIrParaGestao,
}) => {
  const { adicionarDocumento, produtos, encontrarDuplicado } = useFiscal();
  const { adicionarToast } = useToast();
  const { user: googleUser, estruturaDrive, sincronizarDocumento, driveAtivo, loginComGoogle } = useGoogleDrive();

  // Estados de Fotos e Pré-visualização
  const [fotosCapturadas, setFotosCapturadas] = useState<FotoItem[]>([]);
  const [fotoSelecionadaIdx, setFotoSelecionadaIdx] = useState<number>(0);

  // Estados de Processamento
  const [processando, setProcessando] = useState(false);
  const [etapaStatus, setEtapaStatus] = useState<string>('');
  const [progressoEtapa, setProgressoEtapa] = useState<number>(0);
  const [erro, setErro] = useState<string | null>(null);
  const [modalQrAberto, setModalQrAberto] = useState(false);

  // Input Refs para acionamento direto
  const inputCameraRef = useRef<HTMLInputElement>(null);
  const inputGaleriaRef = useRef<HTMLInputElement>(null);
  const inputPdfRef = useRef<HTMLInputElement>(null);
  const inputXmlRef = useRef<HTMLInputElement>(null);

  // 1. Acionar Câmera Nativa do Celular (abre direto a câmera do dispositivo Android/iOS)
  const acionarCamera = () => {
    if (processando) return;
    setErro(null);
    inputCameraRef.current?.click();
  };

  // 2. Acionar Galeria de Imagens
  const acionarGaleria = () => {
    if (processando) return;
    setErro(null);
    inputGaleriaRef.current?.click();
  };

  // 3. Receber Arquivo de Imagem da Câmera ou Galeria
  const handleReceberFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const novasFotos: FotoItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      novasFotos.push({
        id: `foto-${Date.now()}-${i}`,
        url: URL.createObjectURL(file),
        file,
        nome: file.name || `foto_nota_${fotosCapturadas.length + i + 1}.jpg`,
      });
    }

    setFotosCapturadas((prev) => [...prev, ...novasFotos]);
    setFotoSelecionadaIdx(fotosCapturadas.length);
    setErro(null);

    // Limpar o input para permitir selecionar novamente o mesmo arquivo se quiser
    if (e.target) e.target.value = '';
  };

  // Remover foto da lista de pré-visualização
  const removerFoto = (idx: number) => {
    setFotosCapturadas((prev) => {
      const novaLista = prev.filter((_, i) => i !== idx);
      if (fotoSelecionadaIdx >= novaLista.length) {
        setFotoSelecionadaIdx(Math.max(0, novaLista.length - 1));
      }
      return novaLista;
    });
  };

  // Limpar todas as fotos para refazer a captura
  const refazerCaptura = () => {
    setFotosCapturadas([]);
    setFotoSelecionadaIdx(0);
    setErro(null);
    acionarCamera();
  };

  // Converte arquivo para Base64 otimizado
  const converterArquivoBase64 = (file: File): Promise<string> => {
    const lerOriginal = () => new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(file);
    });
    if (!file.type.startsWith('image/')) return lerOriginal();
    // Reduz a foto (máx. 1800px, JPEG 80%): legível para a IA e leve para salvar e enviar.
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        const MAX = 1800;
        const escala = Math.min(1, MAX / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        const ctx = canvas.getContext('2d');
        URL.revokeObjectURL(url);
        if (!ctx) { lerOriginal().then(resolve); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); lerOriginal().then(resolve); };
      img.src = url;
    });
  };

  // 4. Fluxo de Extração com Inteligência Artificial
  const processarFotosComIA = async () => {
    if (fotosCapturadas.length === 0 || processando) return;

    setProcessando(true);
    setErro(null);
    setProgressoEtapa(1);
    setEtapaStatus('Otimizando imagem para máxima legibilidade fiscal...');

    try {
      const fotoPrincipal = fotosCapturadas[0];
      const base64 = await converterArquivoBase64(fotoPrincipal.file);

      setProgressoEtapa(2);
      setEtapaStatus('Inteligência Artificial (Gemini) extraindo dados da nota...');

      const data: any = await processarDocumentoIA({
          imageBase64: base64,
          mimeType: 'image/jpeg',
          fileName: fotoPrincipal.nome,
          produtosExistentes: produtos,
        });

      setProgressoEtapa(3);
      setEtapaStatus('Auditando totais, CNPJ do emitente e itens tributários...');

      const docExtraido = data.documento;
      const duplicada = encontrarDuplicado(docExtraido);
      if (duplicada) {
        adicionarToast({
          tipo: 'aviso',
          titulo: 'Nota já registrada',
          mensagem: `${duplicada.tipo} nº ${duplicada.numero} já existe no F-NOTAS. A foto repetida foi descartada e nada foi duplicado.`,
          acaoTexto: 'Abrir',
          onAcao: () => onIrParaConferencia(duplicada.id),
        });
        setProcessando(false);
        return;
      }
      const docCriado = adicionarDocumento({
        ...docExtraido,
        metadadosCaptura: {
          origem: 'IMAGEM',
          arquivoNome: fotoPrincipal.nome,
          previewUrl: base64,
          dataCaptura: new Date().toISOString(),
          confiancaIa: data.isFallback ? 85 : 96,
        },
      });

      // 10. Salva o registro e a imagem no ambiente individual do usuário no Google Drive (se logado)
      if (googleUser) {
        setProgressoEtapa(4);
        setEtapaStatus('Salvando original em F-NOTAS/IMAGENS e registrando na planilha...');
        sincronizarDocumento(docCriado);
      }

      const totalInconsistencias = docCriado.inconsistencias.length;
      if (totalInconsistencias > 0) {
        adicionarToast({
          tipo: 'aviso',
          titulo: 'Nota Extraída com Alertas',
          mensagem: `A IA identificou ${totalInconsistencias} ponto(s) para sua revisão antes da confirmação.`,
          acaoTexto: 'Revisar Agora',
          onAcao: () => onIrParaConferencia(docCriado.id),
        });
      } else {
        adicionarToast({
          tipo: 'sucesso',
          titulo: 'Dados Extraídos com Sucesso',
          mensagem: `${docCriado.tipo} nº ${docCriado.numero} pronta para revisão final.`,
        });
      }

      setProcessando(false);
      onIrParaConferencia(docCriado.id);
    } catch (err: any) {
      setProcessando(false);
      setErro(err?.message || 'Falha ao processar a imagem. Verifique a iluminação e tente novamente.');
      adicionarToast({
        tipo: 'erro',
        titulo: 'Erro no Processamento',
        mensagem: err?.message || 'Não foi possível extrair os dados da fotografia.',
      });
    }
  };

  // 5. Enviar arquivo PDF
  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessando(true);
    setErro(null);
    setProgressoEtapa(2);
    setEtapaStatus('Lendo documento PDF e extraindo conteúdo...');

    try {
      const base64 = await converterArquivoBase64(file);
      const data: any = await processarDocumentoIA({
          imageBase64: base64,
          mimeType: file.type || 'application/pdf',
          fileName: file.name,
          produtosExistentes: produtos,
        });

      const duplicada = encontrarDuplicado(data.documento);
      if (duplicada) {
        adicionarToast({
          tipo: 'aviso',
          titulo: 'Nota já registrada',
          mensagem: `${duplicada.tipo} nº ${duplicada.numero} já existe no F-NOTAS. A foto repetida foi descartada e nada foi duplicado.`,
          acaoTexto: 'Abrir',
          onAcao: () => onIrParaConferencia(duplicada.id),
        });
        setProcessando(false);
        return;
      }
      const docCriado = adicionarDocumento({
        ...data.documento,
        metadadosCaptura: {
          origem: 'PDF',
          arquivoNome: file.name,
          previewUrl: base64,
          dataCaptura: new Date().toISOString(),
          confiancaIa: 95,
        },
      });

      if (googleUser) {
        sincronizarDocumento(docCriado);
      }

      adicionarToast({
        tipo: 'sucesso',
        titulo: 'PDF Processado com Sucesso',
        mensagem: `Documento nº ${docCriado.numero} pronto para conferência.`,
      });

      setProcessando(false);
      onIrParaConferencia(docCriado.id);
    } catch (err: any) {
      setProcessando(false);
      setErro(err?.message || 'Falha ao processar arquivo PDF.');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  // 6. Importar XML Fiscal
  const handleUploadXml = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessando(true);
    setErro(null);
    setEtapaStatus('Lendo e validando estrutura do XML fiscal...');

    try {
      const conteudoXml = await file.text();
      const resultado = parseXmlFiscal(conteudoXml, file.name);

      if (!resultado.sucesso || !resultado.documento) {
        throw new Error(resultado.erro || 'XML inválido ou corrompido.');
      }

      const duplicada = encontrarDuplicado(resultado.documento);
      if (duplicada) {
        adicionarToast({
          tipo: 'aviso',
          titulo: 'Nota já registrada',
          mensagem: `${duplicada.tipo} nº ${duplicada.numero} já existe no F-NOTAS. O XML repetido foi descartado e nada foi duplicado.`,
          acaoTexto: 'Abrir',
          onAcao: () => onIrParaConferencia(duplicada.id),
        });
        setProcessando(false);
        return;
      }

      const docCriado = adicionarDocumento({
        ...resultado.documento,
        metadadosCaptura: {
          origem: 'XML',
          arquivoNome: file.name,
          dataCaptura: new Date().toISOString(),
          conteudoXmlRaw: conteudoXml,
        },
      });

      if (googleUser) {
        sincronizarDocumento(docCriado);
      }

      adicionarToast({
        tipo: 'sucesso',
        titulo: 'XML Fiscal Importado',
        mensagem: `NF-e nº ${docCriado.numero} importada com dados fidedignos.`,
      });

      setProcessando(false);
      onIrParaConferencia(docCriado.id);
    } catch (err: any) {
      setProcessando(false);
      setErro(err?.message || 'Falha na importação do arquivo XML.');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  // Carregar Exemplo Demo
  const carregarDemo = () => {
    const resultado = parseXmlFiscal(EXEMPLOS_DEMO.xmlSupermercado, 'NFe_Atacadao_Demo.xml');
    if (resultado.sucesso && resultado.documento) {
      const docCriado = adicionarDocumento({
        ...resultado.documento,
        metadadosCaptura: {
          origem: 'XML',
          arquivoNome: 'NFe_Atacadao_Demo.xml',
          dataCaptura: new Date().toISOString(),
          conteudoXmlRaw: EXEMPLOS_DEMO.xmlSupermercado,
        },
      });
      onIrParaConferencia(docCriado.id);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col space-y-5 pb-16 sm:pb-8">
      {/* Inputs ocultos para acionamento direto via botão */}
      {/* 1. Câmera Nativa do Smartphone (Android / iOS aciona câmera diretamente) */}
      <input
        type="file"
        ref={inputCameraRef}
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleReceberFoto}
      />

      {/* 2. Galeria de Imagens */}
      <input
        type="file"
        ref={inputGaleriaRef}
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleReceberFoto}
      />

      {/* 3. Arquivo PDF */}
      <input
        type="file"
        ref={inputPdfRef}
        accept="application/pdf"
        className="hidden"
        onChange={handleUploadPdf}
      />

      {/* 4. Arquivo XML */}
      <input
        type="file"
        ref={inputXmlRef}
        accept=".xml,text/xml,application/xml"
        className="hidden"
        onChange={handleUploadXml}
      />

      {/* Banner de Integração com Google Drive nos Bastidores */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 text-slate-200 rounded-2xl text-xs shadow-xs border border-slate-800">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-teal-400 shrink-0" />
          <span className="truncate">
            {googleUser && driveAtivo ? (
              <>
                Conectado: <strong>F-NOTAS</strong> salvará foto e planilha
              </>
            ) : (
              <button type="button" onClick={() => loginComGoogle()} className="text-amber-300 font-semibold underline">
                Drive desconectado: as notas ficam no aparelho até você tocar aqui para reconectar
              </button>
            )}
          </span>
        </div>
        {estruturaDrive?.fNotasUrl && (
          <a
            href={estruturaDrive.fNotasUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-[11px] font-semibold text-teal-400 hover:text-teal-300 shrink-0 ml-2"
          >
            <span>Ver Pasta</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* Mensagem de Erro Clara com Opção de Tentar Novamente */}
      {erro && (
        <div className="p-4 bg-rose-50 border border-rose-300 rounded-2xl flex items-start justify-between gap-3 text-xs text-rose-800 animate-fade-in shadow-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-900">Não foi possível processar a nota fiscal</p>
              <p className="mt-0.5 text-rose-700 leading-relaxed">{erro}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={acionarCamera}
            className="px-3 py-1.5 bg-rose-600 text-white font-bold rounded-xl shrink-0 hover:bg-rose-700 transition flex items-center gap-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tentar de novo</span>
          </button>
        </div>
      )}

      {/* SE HOUVER FOTOS CAPTURADAS: TELA DE PRÉ-VISUALIZAÇÃO ANTES DO PROCESSAMENTO */}
      {fotosCapturadas.length > 0 ? (
        <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse" />
              <h3 className="font-bold text-slate-900 text-sm">
                Conferir Foto da Nota Fiscal
              </h3>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              Página {fotoSelecionadaIdx + 1} de {fotosCapturadas.length}
            </span>
          </div>

          {/* Área de Visualização Principal da Imagem */}
          <div className="relative w-full aspect-[3/4] sm:aspect-[4/5] max-h-[62vh] rounded-2xl overflow-hidden bg-slate-950 flex items-center justify-center border border-slate-200">
            <img
              src={fotosCapturadas[fotoSelecionadaIdx]?.url}
              alt="Foto da Nota Fiscal"
              className="w-full h-full object-contain"
            />

            {/* Overlay com ação de excluir esta foto */}
            <button
              type="button"
              onClick={() => removerFoto(fotoSelecionadaIdx)}
              className="absolute top-3 right-3 p-2 bg-slate-900/80 hover:bg-rose-600 text-white rounded-xl backdrop-blur-xs transition shadow-md"
              title="Excluir esta foto"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          {/* Se houver mais de uma página/foto capturada: Miniaturas */}
          {fotosCapturadas.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto py-1">
              {fotosCapturadas.map((foto, idx) => (
                <button
                  key={foto.id}
                  type="button"
                  onClick={() => setFotoSelecionadaIdx(idx)}
                  className={`w-16 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                    idx === fotoSelecionadaIdx
                      ? 'border-teal-600 ring-2 ring-teal-200'
                      : 'border-slate-200 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={foto.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Botões de Ação na Base da Pré-visualização (ao alcance do polegar) */}
          <div className="space-y-2.5 pt-2">
            {/* Botão Primário: Extrair Dados com IA */}
            <button
              type="button"
              onClick={processarFotosComIA}
              disabled={processando}
              className="w-full py-4 px-6 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white rounded-2xl font-bold text-base shadow-lg shadow-teal-700/20 flex items-center justify-center gap-2.5 transition duration-150 disabled:opacity-60"
            >
              {processando ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Extraindo dados fiscais...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 text-teal-200" />
                  <span>Extrair Dados da Nota com IA</span>
                  <ArrowRight className="w-5 h-5 ml-1" />
                </>
              )}
            </button>

            {/* Ações Secundárias da Foto: Refazer e Adicionar mais páginas */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={refazerCaptura}
                disabled={processando}
                className="py-3 px-3 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <RotateCcw className="w-4 h-4 text-slate-500" />
                <span>Refazer foto</span>
              </button>

              <button
                type="button"
                onClick={acionarCamera}
                disabled={processando}
                className="py-3 px-3 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition"
              >
                <Plus className="w-4 h-4 text-teal-600" />
                <span>Adicionar página</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* SE NENHUMA FOTO CAPTURADA: TELA PRINCIPAL COM O BOTÃO GIGANTE DE FOTOGRAFIA */
        <div className="space-y-4">
          {/* BOTÃO PRINCIPAL GIGANTE: FOTOGRAFAR NOTA FISCAL (Mobile First) */}
          <div className="bg-gradient-to-b from-white to-slate-50/80 border-2 border-teal-500/80 rounded-3xl p-6 sm:p-8 shadow-md text-center relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

            {/* Ícone de Câmera em Destaque */}
            <div className="mx-auto w-24 h-24 rounded-3xl bg-teal-600 group-hover:bg-teal-700 text-white flex items-center justify-center shadow-xl shadow-teal-600/30 transition-transform duration-200 group-hover:scale-105">
              <Camera className="w-12 h-12 text-white" />
            </div>

            {/* Textos Principais Solicitados */}
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-5 tracking-tight">
              Fotografar documento
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 max-w-xs mx-auto leading-relaxed">
              Capture a nota e extraia os dados automaticamente
            </p>

            {/* Botão de Toque Grande posicionado para o polegar */}
            <div className="mt-6">
              <button
                type="button"
                onClick={acionarCamera}
                disabled={processando}
                className="w-full py-4 px-6 bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-bold text-base rounded-2xl shadow-lg shadow-teal-700/25 flex items-center justify-center gap-3 transition-all duration-150 active:scale-98"
              >
                <Camera className="w-6 h-6 text-teal-100" />
                <span>Tirar foto da nota</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400 mt-3">
              Notas, cupons, contas e recibos: o tipo é reconhecido automaticamente
            </p>
          </div>

          {/* OPÇÕES SECUNDÁRIAS: Galeria, PDF, XML Fiscal e QR Code */}
          <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block px-1">
              Ou envie um arquivo
            </span>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Opção 1: Imagem da Galeria */}
              <button
                type="button"
                onClick={acionarGaleria}
                disabled={processando}
                className="p-3.5 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 rounded-2xl border border-slate-200/90 text-left transition flex items-center gap-3 group"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <Image className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-slate-900 text-xs block truncate">
                    Galeria de fotos
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate">
                    Selecionar imagem salva
                  </span>
                </div>
              </button>

              {/* Opção 2: Enviar PDF */}
              <button
                type="button"
                onClick={() => inputPdfRef.current?.click()}
                disabled={processando}
                className="p-3.5 bg-slate-50 hover:bg-slate-100 active:bg-slate-200 rounded-2xl border border-slate-200/90 text-left transition flex items-center gap-3 group"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-slate-900 text-xs block truncate">
                    Arquivo PDF
                  </span>
                  <span className="text-[10px] text-slate-500 block truncate">
                    DANFE em formato PDF
                  </span>
                </div>
              </button>

            </div>

          </div>
        </div>
      )}

      {/* MODAL DE PROCESSAMENTO COM ETAPAS VISUAIS CLARAS */}
      {processando && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl text-center space-y-5 border border-slate-200">
            <div className="relative mx-auto w-16 h-16">
              <div className="w-16 h-16 rounded-full border-4 border-teal-100 border-t-teal-600 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-teal-600" />
              </div>
            </div>

            <div>
              <h4 className="font-extrabold text-slate-900 text-lg">
                Processando Nota Fiscal
              </h4>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed font-medium">
                {etapaStatus || 'Extraindo e validando dados fiscais...'}
              </p>
            </div>

            {/* Stepper de progresso visual */}
            <div className="space-y-2 text-left bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-[11px]">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    progressoEtapa >= 1 ? 'text-teal-600' : 'text-slate-300'
                  }`}
                />
                <span className={progressoEtapa >= 1 ? 'font-bold text-slate-800' : 'text-slate-400'}>
                  1. Otimização da fotografia
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    progressoEtapa >= 2 ? 'text-teal-600' : 'text-slate-300'
                  }`}
                />
                <span className={progressoEtapa >= 2 ? 'font-bold text-slate-800' : 'text-slate-400'}>
                  2. IA Gemini identificando produtos e valores
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    progressoEtapa >= 3 ? 'text-teal-600' : 'text-slate-300'
                  }`}
                />
                <span className={progressoEtapa >= 3 ? 'font-bold text-slate-800' : 'text-slate-400'}>
                  3. Auditoria fiscal e totalizadores
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`w-4 h-4 ${
                    progressoEtapa >= 4 ? 'text-teal-600' : 'text-slate-300'
                  }`}
                />
                <span className={progressoEtapa >= 4 ? 'font-bold text-slate-800' : 'text-slate-400'}>
                  4. Arquivamento automático no Google Drive
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-400">
              Não feche a tela. Você será levado à tela de conferência em segundos.
            </p>
          </div>
        </div>
      )}

      {/* Modal de Leitura de QR Code */}
      <QrCodeScannerModal
        isOpen={modalQrAberto}
        onClose={() => setModalQrAberto(false)}
        onChaveDetectada={(chave, url) => {
          setModalQrAberto(false);
          adicionarToast({
            tipo: 'info',
            titulo: 'QR Code Identificado',
            mensagem: `Chave fiscal identificada: ${chave.substring(0, 15)}...`,
          });
        }}
        onImportarXmlManual={() => {
          setModalQrAberto(false);
          inputXmlRef.current?.click();
        }}
      />
    </div>
  );
};
