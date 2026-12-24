import { DocumentoFiscal } from '../types';

export interface EstruturaFNotas {
  fNotasId: string;
  fNotasUrl: string;
  imagensId: string;
  imagensUrl: string;
  planilhasId: string;
  planilhasUrl: string;
  planilhaId: string;
  planilhaUrl: string;
}

const CABECALHOS_PLANILHA = [
  'ID Documento',
  'Data Registro',
  'Tipo',
  'Número',
  'Série',
  'Data Emissão',
  'Emitente',
  'CNPJ Emitente',
  'Destinatário',
  'CNPJ Destinatário',
  'Valor Total (R$)',
  'Status Conferência',
  'Operação',
  'Forma Pagamento',
  'Chave de Acesso',
  'Link do Arquivo (Drive)',
  'ID Arquivo Drive',
];

/**
 * Cria ou localiza a pasta raiz F-NOTAS e suas subpastas IMAGENS e PLANILHAS,
 * além da planilha mestra de controle.
 */
export async function inicializarEstruturaFNotas(accessToken: string): Promise<EstruturaFNotas> {
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    'Content-Type': 'application/json',
  };

  // 1. Localizar ou criar pasta raiz "F-NOTAS"
  let fNotasFolder = await buscarPasta(accessToken, 'F-NOTAS');
  if (!fNotasFolder) {
    fNotasFolder = await criarPasta(accessToken, 'F-NOTAS');
  }

  // 2. Localizar ou criar subpasta "IMAGENS" dentro de "F-NOTAS"
  let imagensFolder = await buscarPasta(accessToken, 'IMAGENS', fNotasFolder.id);
  if (!imagensFolder) {
    imagensFolder = await criarPasta(accessToken, 'IMAGENS', fNotasFolder.id);
  }

  // 3. Localizar ou criar subpasta "PLANILHAS" dentro de "F-NOTAS"
  let planilhasFolder = await buscarPasta(accessToken, 'PLANILHAS', fNotasFolder.id);
  if (!planilhasFolder) {
    planilhasFolder = await criarPasta(accessToken, 'PLANILHAS', fNotasFolder.id);
  }

  // 4. Localizar ou criar a Planilha Mestra dentro de "PLANILHAS"
  const nomePlanilha = 'FiscalFlow - Registro de Documentos Fiscais';
  let planilhaInfo = await buscarArquivo(accessToken, nomePlanilha, planilhasFolder.id);

  if (!planilhaInfo) {
    planilhaInfo = await criarPlanilhaMestra(accessToken, nomePlanilha, planilhasFolder.id);
  }

  return {
    fNotasId: fNotasFolder.id,
    fNotasUrl: fNotasFolder.webViewLink || `https://drive.google.com/drive/folders/${fNotasFolder.id}`,
    imagensId: imagensFolder.id,
    imagensUrl: imagensFolder.webViewLink || `https://drive.google.com/drive/folders/${imagensFolder.id}`,
    planilhasId: planilhasFolder.id,
    planilhasUrl: planilhasFolder.webViewLink || `https://drive.google.com/drive/folders/${planilhasFolder.id}`,
    planilhaId: planilhaInfo.id,
    planilhaUrl: planilhaInfo.webViewLink || `https://docs.google.com/spreadsheets/d/${planilhaInfo.id}/edit`,
  };
}

/**
 * Busca pasta no Google Drive por nome e parentId opcional
 */
async function buscarPasta(
  accessToken: string,
  nome: string,
  parentId?: string
): Promise<{ id: string; webViewLink?: string } | null> {
  let query = `mimeType='application/vnd.google-apps.folder' and name='${nome}' and trashed=false`;
  if (parentId) {
    query += ` and '${parentId}' in parents`;
  }

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,webViewLink)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    throw new Error(`Falha ao consultar pasta ${nome}: ${res.statusText}`);
  }

  const data = await res.json();
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

/**
 * Cria uma pasta no Google Drive
 */
async function criarPasta(
  accessToken: string,
  nome: string,
  parentId?: string
): Promise<{ id: string; webViewLink?: string }> {
  const metadata: any = {
    name: nome,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    metadata.parents = [parentId];
  }

  const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(metadata),
  });

  if (!res.ok) {
    throw new Error(`Falha ao criar pasta ${nome}: ${res.statusText}`);
  }

  return await res.json();
}

/**
 * Busca arquivo por nome e parentId
 */
async function buscarArquivo(
  accessToken: string,
  nome: string,
  parentId: string
): Promise<{ id: string; webViewLink?: string } | null> {
  const query = `name='${nome}' and '${parentId}' in parents and trashed=false`;
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name,webViewLink)`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!res.ok) {
    throw new Error(`Falha ao buscar arquivo ${nome}: ${res.statusText}`);
  }

  const data = await res.json();
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

/**
 * Cria a Planilha Mestra no Google Sheets dentro da pasta PLANILHAS e insere os cabeçalhos
 */
async function criarPlanilhaMestra(
  accessToken: string,
  nome: string,
  planilhasFolderId: string
): Promise<{ id: string; webViewLink?: string }> {
  // Criar o arquivo no Google Drive como planilha diretamente dentro de PLANILHAS
  const metadata = {
    name: nome,
    mimeType: 'application/vnd.google-apps.spreadsheet',
    parents: [planilhasFolderId],
  };

  const res = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(metadata),
  });

  if (!res.ok) {
    throw new Error(`Erro ao criar planilha ${nome}: ${res.statusText}`);
  }

  const fileData = await res.json();
  const spreadsheetId = fileData.id;

  // Inserir cabeçalhos padrão na primeira linha
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1:Q1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [CABECALHOS_PLANILHA],
      }),
    }
  );

  return fileData;
}

/**
 * Faz upload do arquivo original (imagem, PDF ou XML) para a pasta IMAGENS do Google Drive
 */
export async function fazerUploadArquivoOriginal(
  accessToken: string,
  imagensFolderId: string,
  nomeArquivo: string,
  mimeType: string,
  conteudoBlobOuBase64: Blob | string
): Promise<{ fileId: string; webViewLink: string }> {
  let blob: Blob;

  if (typeof conteudoBlobOuBase64 === 'string') {
    if (conteudoBlobOuBase64.startsWith('data:')) {
      const arr = conteudoBlobOuBase64.split(',');
      const mime = arr[0].match(/:(.*?);/)?.[1] || mimeType;
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      blob = new Blob([u8arr], { type: mime });
    } else {
      // String de texto como XML
      blob = new Blob([conteudoBlobOuBase64], { type: mimeType });
    }
  } else {
    blob = conteudoBlobOuBase64;
  }

  const boundary = '-------FiscalFlowBoundary' + Math.random().toString(36).substring(2);
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadata = {
    name: nomeArquivo,
    mimeType: blob.type || mimeType || 'image/jpeg',
    parents: [imagensFolderId],
  };

  const metadataPart = `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(
    metadata
  )}`;

  // Converte partes para ArrayBuffer
  const metadataBuffer = new TextEncoder().encode(metadataPart);
  const mediaHeader = `${delimiter}Content-Type: ${blob.type || mimeType}\r\n\r\n`;
  const mediaHeaderBuffer = new TextEncoder().encode(mediaHeader);
  const mediaBuffer = await blob.arrayBuffer();
  const closeBuffer = new TextEncoder().encode(closeDelimiter);

  const totalLength =
    metadataBuffer.byteLength +
    mediaHeaderBuffer.byteLength +
    mediaBuffer.byteLength +
    closeBuffer.byteLength;

  const combined = new Uint8Array(totalLength);
  let offset = 0;
  combined.set(metadataBuffer, offset);
  offset += metadataBuffer.byteLength;
  combined.set(mediaHeaderBuffer, offset);
  offset += mediaHeaderBuffer.byteLength;
  combined.set(new Uint8Array(mediaBuffer), offset);
  offset += mediaBuffer.byteLength;
  combined.set(closeBuffer, offset);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: combined,
    }
  );

  if (!res.ok) {
    const erroTxt = await res.text();
    throw new Error(`Erro ao enviar arquivo ao Google Drive: ${erroTxt}`);
  }

  const data = await res.json();
  return {
    fileId: data.id,
    webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`,
  };
}

/**
 * Registra uma nota fiscal na Planilha Mestra dentro de PLANILHAS
 */
export async function registrarNotaNaPlanilha(
  accessToken: string,
  spreadsheetId: string,
  doc: DocumentoFiscal,
  driveFileLink: string,
  driveFileId: string
): Promise<void> {
  const linha = [
    doc.id,
    new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR'),
    doc.tipo,
    doc.numero,
    doc.serie || '1',
    doc.dataEmissao,
    doc.emitente.razaoSocial,
    doc.emitente.cnpjCpf,
    doc.destinatario.razaoSocial,
    doc.destinatario.cnpjCpf,
    doc.totais.valorTotal,
    doc.statusConferencia,
    doc.operacao,
    doc.cobranca.formaPagamento,
    doc.chaveAcesso || 'N/A',
    driveFileLink,
    driveFileId,
  ];

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A:Q:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [linha],
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Erro ao registrar nota na planilha: ${errText}`);
  }
}

/**
 * Sincroniza um documento fiscal individual (sobe arquivo para IMAGENS e grava linha na PLANILHA)
 */
export async function sincronizarDocumentoComDrive(
  accessToken: string,
  estrutura: EstruturaFNotas,
  doc: DocumentoFiscal
): Promise<{ driveFileId: string; driveFileUrl: string; planilhaUrl: string }> {
  // 1. Obter conteúdo do arquivo
  let nomeArquivo = `${doc.tipo}_${doc.numero}_${doc.dataEmissao || 'doc'}`;
  let mimeType = 'image/jpeg';
  let conteudo: string | Blob = '';

  if (doc.metadadosCaptura?.conteudoXmlRaw) {
    nomeArquivo += '.xml';
    mimeType = 'application/xml';
    conteudo = doc.metadadosCaptura.conteudoXmlRaw;
  } else if (doc.metadadosCaptura?.previewUrl) {
    nomeArquivo += '.jpg';
    mimeType = 'image/jpeg';
    conteudo = doc.metadadosCaptura.previewUrl;
  } else {
    // Espelho textual caso não haja arquivo original
    nomeArquivo += '.txt';
    mimeType = 'text/plain';
    conteudo = `DOCUMENTO FISCAL - NOTAFLUXO\nTipo: ${doc.tipo}\nNúmero: ${doc.numero}\nEmitente: ${doc.emitente.razaoSocial} (${doc.emitente.cnpjCpf})\nTotal: R$ ${doc.totais.valorTotal}\nChave: ${doc.chaveAcesso}`;
  }

  // 2. Upload para a pasta IMAGENS
  const uploadResult = await fazerUploadArquivoOriginal(
    accessToken,
    estrutura.imagensId,
    nomeArquivo,
    mimeType,
    conteudo
  );

  // 3. Registrar na planilha mestra em PLANILHAS
  await registrarNotaNaPlanilha(
    accessToken,
    estrutura.planilhaId,
    doc,
    uploadResult.webViewLink,
    uploadResult.fileId
  );

  return {
    driveFileId: uploadResult.fileId,
    driveFileUrl: uploadResult.webViewLink,
    planilhaUrl: estrutura.planilhaUrl,
  };
}
