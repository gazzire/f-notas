import { DocumentoFiscal } from '../types';
import { diagnosticarDocumento, textoErrosItem } from '../utils/diagnostico';

export interface EstruturaFNotas {
  fNotasId: string;
  fNotasUrl: string;
  imagensId: string;
  imagensUrl: string;
  planilhasId: string;
  planilhasUrl: string;
  planilhaId: string;
  planilhaUrl: string;
  estoqueId?: string;
  estoqueUrl?: string;
  lixeiraId?: string;
  lixeiraUrl?: string;
}

const CABECALHOS_PLANILHA = [
  'ID Documento', 'ID Item', 'Data Captura', 'Data Emissão', 'Tipo Documento', 'Categoria Documento',
  'Número', 'Série', 'Fornecedor/Emitente', 'CNPJ Emitente', 'Destinatário', 'CNPJ Destinatário',
  'Descrição Original', 'Produto Padronizado', 'Categoria Produto', 'Quantidade', 'Unidade',
  'Valor Unitário', 'Valor Total Item', 'Desconto Item', 'Valor Total Documento', 'Forma Pagamento',
  'Condição Pagamento', 'Categoria Despesa/Operação', 'Movimenta Estoque', 'Conferir Item',
  'Link Imagem (Drive)', 'Status Conferência', 'Status Sincronização',
];
const CABECALHOS_ESTOQUE = [
  'ID Movimento', 'Data Movimentação', 'Produto', 'Categoria Produto', 'Código de Barras', 'Fornecedor',
  'ID Documento Origem', 'Nº Documento', 'Tipo Movimentação', 'Quantidade', 'Unidade', 'Custo Unitário',
  'Custo Total', 'Saldo Calculado', 'Link Documento (Drive)', 'Status Conferência', 'Erros / Avisos',
];
const NI = 'não identificado';
const v = (x: any) => (x === undefined || x === null || x === '' ? NI : x);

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

  // 3b. Pasta "LIXEIRA" (itens apagados ficam aqui até a exclusão definitiva)
  const lixeiraFolder = await garantirPasta(accessToken, 'LIXEIRA', fNotasFolder.id);

  // 4. Localizar ou criar a Planilha Mestra dentro de "PLANILHAS"
  const nomePlanilha = 'F-NOTAS - Documentos';
  let planilhaInfo = await buscarArquivo(accessToken, nomePlanilha, planilhasFolder.id);
  if (!planilhaInfo) {
    planilhaInfo = await criarPlanilhaMestra(accessToken, nomePlanilha, planilhasFolder.id, CABECALHOS_PLANILHA);
  }
  const nomeEstoque = 'F-NOTAS - Estoque (Entradas e Saídas)';
  let estoqueInfo = await buscarArquivo(accessToken, nomeEstoque, planilhasFolder.id);
  if (!estoqueInfo) {
    estoqueInfo = await criarPlanilhaMestra(accessToken, nomeEstoque, planilhasFolder.id, CABECALHOS_ESTOQUE);
  }

  return {
    lixeiraId: lixeiraFolder.id,
    lixeiraUrl: lixeiraFolder.webViewLink || `https://drive.google.com/drive/folders/${lixeiraFolder.id}`,
    fNotasId: fNotasFolder.id,
    fNotasUrl: fNotasFolder.webViewLink || `https://drive.google.com/drive/folders/${fNotasFolder.id}`,
    imagensId: imagensFolder.id,
    imagensUrl: imagensFolder.webViewLink || `https://drive.google.com/drive/folders/${imagensFolder.id}`,
    planilhasId: planilhasFolder.id,
    planilhasUrl: planilhasFolder.webViewLink || `https://drive.google.com/drive/folders/${planilhasFolder.id}`,
    planilhaId: planilhaInfo.id,
    planilhaUrl: planilhaInfo.webViewLink || `https://docs.google.com/spreadsheets/d/${planilhaInfo.id}/edit`,
    estoqueId: estoqueInfo.id,
    estoqueUrl: estoqueInfo.webViewLink || `https://docs.google.com/spreadsheets/d/${estoqueInfo.id}/edit`,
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
  planilhasFolderId: string,
  cabecalhos: string[] = CABECALHOS_PLANILHA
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
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [cabecalhos],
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
  const d: any = doc;
  const agora = new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR');
  const base = (it: any) => [
    doc.id, it ? it.id : NI, agora, v(doc.dataEmissao), v(doc.tipo), v(d.categoriaDocumento),
    v(doc.numero), v(doc.serie), v(doc.emitente?.razaoSocial), v(doc.emitente?.cnpjCpf),
    v(doc.destinatario?.razaoSocial), v(doc.destinatario?.cnpjCpf),
    it ? v(it.descricao) : NI, it ? v(it.descricaoPadronizada) : NI, it ? v(it.categoriaProduto) : NI,
    it ? v(it.quantidade) : NI, it ? v(it.unidade) : NI, it ? v(it.valorUnitario) : NI, it ? v(it.valorTotal) : NI,
    it ? v(it.desconto) : NI, v(doc.totais?.valorTotal), v(doc.cobranca?.formaPagamento), v(doc.cobranca?.condicao),
    v(doc.categoriaFinanceiraDefinida || d.categoriaFinanceiraSugerida), d.movimentaEstoque === false ? 'Não' : 'Sim',
    it && it.conferir ? 'Sim' : 'Não', driveFileLink, v(doc.statusConferencia), 'Sincronizado',
  ];
  const linhas = (doc.itens && doc.itens.length ? doc.itens : [null]).map(base);

  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: linhas,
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

  // Evita duplicar: se o mesmo arquivo já está em IMAGENS, reaproveita e não registra de novo
  const existente = await buscarArquivo(accessToken, nomeArquivo, estrutura.imagensId);
  if (existente) {
    return {
      driveFileId: existente.id,
      driveFileUrl: existente.webViewLink || `https://drive.google.com/file/d/${existente.id}/view`,
      planilhaUrl: estrutura.planilhaUrl,
    };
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

/**
 * Registra na planilha de Estoque as movimentações geradas por um documento confirmado.
 */
export async function registrarMovimentosNaPlanilha(
  accessToken: string,
  estoqueId: string,
  doc: DocumentoFiscal,
  movimentos: any[]
): Promise<void> {
  if (!movimentos.length) return;
  await garantirCabecalhoEstoque(accessToken, estoqueId);
  await removerLinhasDoDocumento(accessToken, estoqueId, doc.id, 'G');
  const diag = diagnosticarDocumento(doc);
  const linhas = movimentos.map((m) => {
    const it: any = doc.itens.find((i: any) => i.produtoCadastradoId === m.produtoId || i.descricao === m.produtoNome) || {};
    return [
      m.id, new Date(m.data).toLocaleString('pt-BR'), v(m.produtoNome), v(it.categoriaProduto), v(it.codigoBarras),
      v(doc.emitente?.razaoSocial), doc.id, v(doc.numero), m.tipo, m.quantidade, v(it.unidade), m.custoUnitario,
      m.valorTotal, m.saldoResultante, (doc as any).driveFileUrl || NI, 'CONFERIDO',
      textoErrosItem(diag, Math.max(0, doc.itens.indexOf(it))),
    ];
  });
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${estoqueId}/values/A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: linhas }),
    }
  );
  if (!res.ok) throw new Error(`Erro ao registrar estoque na planilha: ${await res.text()}`);
}

const API = 'https://sheets.googleapis.com/v4/spreadsheets/';
const cabecalhoOk = new Set<string>();

async function garantirCabecalhoEstoque(token: string, id: string) {
  if (cabecalhoOk.has(id)) return;
  const res = await fetch(`${API}${id}/values/A1:Q1?valueInputOption=RAW`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ values: [CABECALHOS_ESTOQUE] }),
  });
  if (!res.ok) throw new Error(`Erro ao preparar planilha de Estoque: ${await res.text()}`);
  cabecalhoOk.add(id);
}

/** Lê uma coluna inteira (ex.: 'A') e devolve os valores. */
async function lerColuna(token: string, id: string, col: string): Promise<string[]> {
  const res = await fetch(`${API}${id}/values/${col}:${col}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Erro ao ler planilha: ${await res.text()}`);
  const j = await res.json();
  return (j.values || []).map((r: any[]) => String(r[0] ?? ''));
}

/** Remove da planilha as linhas cujo valor na coluna informada é o ID do documento. */
export async function removerLinhasDoDocumento(token: string, id: string, docId: string, col: string): Promise<number> {
  const valores = await lerColuna(token, id, col);
  const linhas = valores.map((v, i) => (v === docId ? i : -1)).filter((i) => i > 0).reverse();
  if (!linhas.length) return 0;
  const meta = await fetch(`${API}${id}?fields=sheets.properties.sheetId`, { headers: { Authorization: `Bearer ${token}` } });
  if (!meta.ok) throw new Error(`Erro ao ler planilha: ${await meta.text()}`);
  const sheetId = (await meta.json()).sheets?.[0]?.properties?.sheetId ?? 0;
  const res = await fetch(`${API}${id}:batchUpdate`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requests: linhas.map((i) => ({ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: i, endIndex: i + 1 } } })),
    }),
  });
  if (!res.ok) throw new Error(`Erro ao atualizar planilha: ${await res.text()}`);
  return linhas.length;
}

/** Lança na planilha de Estoque as entradas de um documento ainda não conferido (status A CONFERIR). */
export async function registrarEntradasPendentes(token: string, estoqueId: string, doc: DocumentoFiscal): Promise<number> {
  const d: any = doc;
  if (d.movimentaEstoque === false) return 0;
  await garantirCabecalhoEstoque(token, estoqueId);
  await removerLinhasDoDocumento(token, estoqueId, doc.id, 'G');
  const diag = diagnosticarDocumento(doc);
  const tipo = doc.operacao === 'VENDA' ? 'SAIDA' : 'ENTRADA';
  const linhas = (doc.itens || [])
    .map((it: any, i) => (it.controlarEstoque === false ? null : [
      `pend-${doc.id}-${i}`, new Date().toLocaleString('pt-BR'), v(it.descricaoPadronizada || it.descricao), v(it.categoriaProduto),
      v(it.codigoBarras), v(doc.emitente?.razaoSocial), doc.id, v(doc.numero), tipo, v(it.quantidade), v(it.unidade),
      v(it.valorUnitario), v(it.valorTotal), 'após conferência', d.driveFileUrl || NI, 'A CONFERIR', textoErrosItem(diag, i),
    ]))
    .filter(Boolean);
  if (!linhas.length) return 0;
  const res = await fetch(`${API}${estoqueId}/values/A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ values: linhas }),
  });
  if (!res.ok) throw new Error(`Erro ao registrar estoque na planilha: ${await res.text()}`);
  return linhas.length;
}

/** Atualiza a planilha de Documentos: troca as linhas do documento pela versão atual (status, valores). */
export async function atualizarDocumentoNaPlanilha(token: string, planilhaId: string, doc: DocumentoFiscal): Promise<void> {
  await removerLinhasDoDocumento(token, planilhaId, doc.id, 'A');
  await registrarNotaNaPlanilha(token, planilhaId, doc, (doc as any).driveFileUrl || NI, (doc as any).driveFileId || '');
}

/** Lê a planilha de Documentos e reconstrói os documentos (para recuperar em outro aparelho). */
export async function lerDocumentosDaPlanilha(token: string, planilhaId: string): Promise<any[]> {
  const res = await fetch(`${API}${planilhaId}/values/A2:AC`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Erro ao ler planilha de Documentos: ${await res.text()}`);
  const rows: any[][] = (await res.json()).values || [];
  const n = (x: any) => { const t = String(x ?? '').replace(/\./g, '').replace(',', '.'); const f = Number(t); return x === NI || x === undefined || isNaN(f) ? 0 : f; };
  const s = (x: any) => (x === NI || x === undefined ? '' : String(x));
  const mapa = new Map<string, any>();
  for (const r of rows) {
    const id = s(r[0]); if (!id) continue;
    let doc = mapa.get(id);
    if (!doc) {
      const link = s(r[26]);
      doc = {
        id, tipo: s(r[4]) || 'OUTRO', operacao: 'COMPRA', categoriaDocumento: s(r[5]), numero: s(r[6]), serie: s(r[7]),
        dataEmissao: s(r[3]).slice(0, 10), emitente: { razaoSocial: s(r[8]), cnpjCpf: s(r[9]) },
        destinatario: { razaoSocial: s(r[10]), cnpjCpf: s(r[11]) }, itens: [],
        totais: { valorProdutos: 0, valorFrete: 0, valorSeguro: 0, valorDesconto: 0, outrasDespesas: 0, valorTotal: n(r[20]) },
        cobranca: { formaPagamento: s(r[21]) || 'OUTROS', condicao: s(r[22]) || 'A_VISTA', parcelas: [] },
        categoriaFinanceiraSugerida: s(r[23]), categoriaFinanceiraDefinida: s(r[23]),
        movimentaEstoque: s(r[24]) !== 'Não', statusConferencia: s(r[27]) || 'PENDENTE', inconsistencias: [],
        metadadosCaptura: { origem: 'IMAGEM', dataCaptura: new Date().toISOString(), previewUrl: '' },
        driveFileUrl: link, driveFileId: (link.match(/\/d\/([^/]+)/) || [])[1] || '', driveSincronizado: true,
        dataCriacao: new Date().toISOString(), dataAtualizacao: new Date().toISOString(), recuperadoDoDrive: true,
      };
      mapa.set(id, doc);
    }
    if (s(r[1]) && s(r[1]) !== NI) {
      doc.itens.push({
        id: s(r[1]), descricao: s(r[12]), descricaoPadronizada: s(r[13]), categoriaProduto: s(r[14]),
        quantidade: n(r[15]), unidade: s(r[16]) || 'UN', valorUnitario: n(r[17]), valorTotal: n(r[18]), desconto: n(r[19]),
        conferir: s(r[25]) === 'Sim', controlarEstoque: s(r[24]) !== 'Não', statusVinculo: 'pendente',
      });
    }
  }
  return [...mapa.values()];
}

// ===================== LIXEIRA (F-NOTAS/LIXEIRA) =====================
const DRIVE = 'https://www.googleapis.com/drive/v3/files';

async function garantirPasta(token: string, nome: string, parentId: string) {
  return (await buscarPasta(token, nome, parentId)) || (await criarPasta(token, nome, parentId));
}

async function listarArquivos(token: string, folderId: string): Promise<{ id: string; name: string }[]> {
  const out: any[] = [];
  let page = '';
  do {
    const q = encodeURIComponent(`'${folderId}' in parents and trashed=false`);
    const res = await fetch(`${DRIVE}?q=${q}&fields=nextPageToken,files(id,name)&pageSize=1000${page ? `&pageToken=${page}` : ''}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`Erro ao listar arquivos: ${await res.text()}`);
    const j = await res.json();
    out.push(...(j.files || []));
    page = j.nextPageToken || '';
  } while (page);
  return out;
}

async function moverArquivo(token: string, id: string, de: string, para: string) {
  const res = await fetch(`${DRIVE}/${id}?addParents=${para}&removeParents=${de}&fields=id`, {
    method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: '{}',
  });
  if (!res.ok) throw new Error(`Erro ao mover arquivo: ${await res.text()}`);
}

async function lerLinhas(token: string, id: string, faixa: string): Promise<any[][]> {
  const res = await fetch(`${API}${id}/values/${faixa}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Erro ao ler planilha: ${await res.text()}`);
  return (await res.json()).values || [];
}

async function limparLinhas(token: string, id: string, faixa: string) {
  const res = await fetch(`${API}${id}/values/${faixa}:clear`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Erro ao limpar planilha: ${await res.text()}`);
}

async function anexarLinhas(token: string, id: string, linhas: any[][]) {
  if (!linhas.length) return;
  const res = await fetch(`${API}${id}/values/A1:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ values: linhas }),
  });
  if (!res.ok) throw new Error(`Erro ao restaurar planilha: ${await res.text()}`);
}

export interface PacoteLixeira {
  criadoEm: string;
  dadosApp: any;
  linhasDocumentos: any[][];
  linhasEstoque: any[][];
  imagens: { id: string; name: string }[];
  backupFileId?: string;
}

/** Move fotos para F-NOTAS/LIXEIRA, guarda as linhas das planilhas num backup lá dentro e deixa as planilhas só com cabeçalho. */
export async function moverTudoParaLixeira(token: string, e: EstruturaFNotas, dadosApp: any): Promise<PacoteLixeira> {
  const lixeira = await garantirPasta(token, 'LIXEIRA', e.fNotasId);
  const linhasDocumentos = await lerLinhas(token, e.planilhaId, 'A2:AC');
  const linhasEstoque = e.estoqueId ? await lerLinhas(token, e.estoqueId, 'A2:Q') : [];
  const imagens = await listarArquivos(token, e.imagensId);
  const pacote: PacoteLixeira = { criadoEm: new Date().toISOString(), dadosApp, linhasDocumentos, linhasEstoque, imagens };
  const nome = `backup_${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`;
  const up = await fazerUploadArquivoOriginal(token, lixeira.id, nome, 'application/json', JSON.stringify(pacote));
  pacote.backupFileId = up.fileId;
  for (const f of imagens) await moverArquivo(token, f.id, e.imagensId, lixeira.id);
  await limparLinhas(token, e.planilhaId, 'A2:AC');
  if (e.estoqueId) await limparLinhas(token, e.estoqueId, 'A2:Q');
  await salvarControle(token, e, { resetEm: pacote.criadoEm });
  return pacote;
}

/** Devolve fotos para IMAGENS e as linhas às planilhas. */
export async function restaurarDaLixeira(token: string, e: EstruturaFNotas, p: PacoteLixeira) {
  const lixeira = await garantirPasta(token, 'LIXEIRA', e.fNotasId);
  for (const f of p.imagens) await moverArquivo(token, f.id, lixeira.id, e.imagensId).catch(() => {});
  await anexarLinhas(token, e.planilhaId, p.linhasDocumentos);
  if (e.estoqueId) await anexarLinhas(token, e.estoqueId, p.linhasEstoque);
  await salvarControle(token, e, { resetEm: null, restauradoEm: new Date().toISOString() });
}

/** Excluir definitivamente: envia o conteúdo de F-NOTAS/LIXEIRA para a lixeira do Google Drive (recuperável por 30 dias lá). */
export async function esvaziarLixeiraDrive(token: string, e: EstruturaFNotas) {
  const lixeira = await buscarPasta(token, 'LIXEIRA', e.fNotasId);
  if (!lixeira) return;
  for (const f of await listarArquivos(token, lixeira.id)) {
    await fetch(`${DRIVE}/${f.id}`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) });
  }
}

/** Arquivo de controle (F-NOTAS/controle.json) para outros aparelhos saberem que houve limpeza. */
export async function lerControle(token: string, e: EstruturaFNotas): Promise<any> {
  const f = await buscarArquivo(token, 'controle.json', e.fNotasId);
  if (!f) return {};
  const res = await fetch(`${DRIVE}/${f.id}?alt=media`, { headers: { Authorization: `Bearer ${token}` } });
  return res.ok ? res.json().catch(() => ({})) : {};
}

async function salvarControle(token: string, e: EstruturaFNotas, dados: any) {
  const f = await buscarArquivo(token, 'controle.json', e.fNotasId);
  const corpo = JSON.stringify(dados);
  if (f) {
    const res = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${f.id}?uploadType=media`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: corpo });
    if (!res.ok) throw new Error(`Erro ao salvar controle: ${await res.text()}`);
  } else {
    await fazerUploadArquivoOriginal(token, e.fNotasId, 'controle.json', 'application/json', corpo);
  }
}
