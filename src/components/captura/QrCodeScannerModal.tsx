import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, X, AlertTriangle, CheckCircle, Upload, ShieldCheck, ArrowRight, ExternalLink } from 'lucide-react';

interface QrCodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChaveDetectada: (chave: string, urlOriginal: string) => void;
  onImportarXmlManual: () => void;
}

export const QrCodeScannerModal: React.FC<QrCodeScannerModalProps> = ({
  isOpen,
  onClose,
  onChaveDetectada,
  onImportarXmlManual,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [streamAtivo, setStreamAtivo] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [qrDetectado, setQrDetectado] = useState<{
    url: string;
    chaveAcesso?: string;
    uf?: string;
    sefazAutorizada: boolean;
  } | null>(null);
  const animFrameId = useRef<number | null>(null);

  // Iniciar câmera quando o modal abrir
  useEffect(() => {
    if (!isOpen) {
      pararCamera();
      return;
    }

    setCameraError(null);
    setQrDetectado(null);
    iniciarCamera();

    return () => {
      pararCamera();
    };
  }, [isOpen]);

  const iniciarCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setStreamAtivo(true);
        escanearFrame();
      }
    } catch (err: any) {
      console.warn('Erro ao acessar câmera:', err);
      setCameraError('Não foi possível acessar a câmera. Você pode fazer upload de uma foto com o QR Code abaixo.');
      setStreamAtivo(false);
    }
  };

  const pararCamera = () => {
    if (animFrameId.current) {
      cancelAnimationFrame(animFrameId.current);
      animFrameId.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setStreamAtivo(false);
  };

  const processarPayloadQrCode = (conteudo: string) => {
    // Lista segura de domínios SEFAZ autorizados para NFC-e / NF-e
    const dominiosPermitidosSefaz = [
      'fazenda.sp.gov.br',
      'sefaz.rs.gov.br',
      'sefaz.mg.gov.br',
      'fazenda.rj.gov.br',
      'sefaz.ba.gov.br',
      'sefaz.pr.gov.br',
      'fazenda.gov.br',
      'nfe.fazenda.gov.br',
      'nfce.fazenda.sp.gov.br',
    ];

    let sefazAutorizada = false;
    let chaveAcesso: string | undefined;

    try {
      const urlObj = new URL(conteudo);
      sefazAutorizada = dominiosPermitidosSefaz.some((d) => urlObj.hostname.includes(d));

      // Extrair parâmetro 'p' típico de QR Code de NFC-e (ex: ...?p=352610...|2|1|1|...)
      const paramP = urlObj.searchParams.get('p') || urlObj.searchParams.get('chNFe');
      if (paramP) {
        const primeiraParte = paramP.split('|')[0];
        const apenasDigitos = primeiraParte.replace(/\D/g, '');
        if (apenasDigitos.length >= 44) {
          chaveAcesso = apenasDigitos.substring(0, 44);
        }
      }
    } catch {
      // Se não for URL, verificar se são 44 dígitos diretos
      const digitos = conteudo.replace(/\D/g, '');
      if (digitos.length === 44) {
        chaveAcesso = digitos;
        sefazAutorizada = true;
      }
    }

    setQrDetectado({
      url: conteudo,
      chaveAcesso,
      sefazAutorizada,
    });
  };

  const escanearFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (video.readyState === video.HAVE_ENOUGH_DATA && ctx) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code && code.data) {
        processarPayloadQrCode(code.data);
        pararCamera();
        return;
      }
    }

    animFrameId.current = requestAnimationFrame(escanearFrame);
  };

  const handleUploadFotoQr = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imgData = ctx.getImageData(0, 0, img.width, img.height);
          const code = jsQR(imgData.data, imgData.width, imgData.height);
          if (code && code.data) {
            processarPayloadQrCode(code.data);
            pararCamera();
          } else {
            alert('Nenhum QR Code legível foi detectado na imagem enviada.');
          }
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-400" />
            <h3 className="font-semibold text-white text-base">Leitor de QR Code Fiscal (NFC-e / SAT)</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {!qrDetectado ? (
            <div>
              <div className="relative aspect-video bg-black rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
                <video ref={videoRef} className="w-full h-full object-cover" />
                <canvas ref={canvasRef} className="hidden" />

                {/* Retículo de Alinhamento */}
                {streamAtivo && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-48 border-2 border-dashed border-emerald-400/80 rounded-2xl animate-pulse flex items-center justify-center">
                      <div className="w-40 h-40 border border-emerald-500/30 rounded-xl" />
                    </div>
                  </div>
                )}

                {cameraError && (
                  <div className="absolute inset-0 bg-slate-900/90 p-6 flex flex-col items-center justify-center text-center">
                    <AlertTriangle className="w-10 h-10 text-amber-400 mb-2" />
                    <p className="text-sm text-slate-300 mb-4">{cameraError}</p>
                    <label className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-sm font-medium cursor-pointer transition">
                      <Upload className="w-4 h-4" />
                      Enviar imagem com QR Code
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleUploadFotoQr}
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <span>Aponte a câmera para o QR Code do cupom fiscal.</span>
                <label className="text-emerald-400 hover:underline cursor-pointer flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" />
                  Carregar arquivo de imagem
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadFotoQr}
                  />
                </label>
              </div>
            </div>
          ) : (
            /* Resultado da Leitura com Esclarecimento Regulatório Obrigatório */
            <div className="space-y-4">
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-start gap-3">
                <CheckCircle className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-emerald-300 text-sm">QR Code Identificado com Sucesso!</h4>
                  <p className="text-xs text-slate-300 mt-1 font-mono break-all line-clamp-2">
                    {qrDetectado.url}
                  </p>
                </div>
              </div>

              {qrDetectado.chaveAcesso ? (
                <div className="p-4 bg-slate-800/80 rounded-xl border border-slate-700">
                  <span className="text-xs text-slate-400 uppercase font-semibold">Chave de Acesso Extraída (44 dígitos):</span>
                  <div className="font-mono text-sm text-emerald-300 mt-1 font-bold break-all">
                    {qrDetectado.chaveAcesso}
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300">
                  A URL do QR Code não continha a chave de 44 dígitos explícita.
                </div>
              )}

              {/* Aviso Regulatório da SEFAZ exigido pela especificação */}
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Regra Fiscal & Limitação de Download Automático:
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Conforme a regulamentação dos fiscos estaduais (SEFAZ), a simples leitura do QR Code identifica o documento, mas <strong>não disponibiliza o XML público sem certificado digital A1/A3 autenticado</strong>.
                </p>
                <p className="text-xs text-slate-400">
                  Para prosseguir com os dados integrais, você pode importar o XML fornecido pelo emitente ou continuar a conferência com a chave capturada e OCR da foto.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (qrDetectado.chaveAcesso) {
                      onChaveDetectada(qrDetectado.chaveAcesso, qrDetectado.url);
                    } else {
                      onChaveDetectada('', qrDetectado.url);
                    }
                    onClose();
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-semibold transition"
                >
                  <span>Continuar com Chave Identificada</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onImportarXmlManual();
                  }}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-sm font-medium transition"
                >
                  <Upload className="w-4 h-4" />
                  <span>Importar XML Fiscal</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
