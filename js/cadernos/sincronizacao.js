'use strict';
// =====================================================================
// cadernos/sincronizacao.js: Cadernos: manda as páginas e os arquivos para o Supabase e puxa o
// que mudou em outro aparelho ("o mais novo ganha").
// =====================================================================

let tEnvio = null,
  enviando = false;
// envia as páginas alteradas daqui a 2 segundos
function agendarEnvio() {
  clearTimeout(tEnvio);
  tEnvio = setTimeout(enviar, 2000);
}
// envia para o Supabase as páginas que mudaram ("sujas")
async function enviar() {
  const Sy = Sync;
  if (!Sy.cli || !Sy.user || !sujas.size) return;
  if (enviando) {
    agendarEnvio();
    return;
  }
  enviando = true;
  const ids = Array.from(sujas);
  const linhas = ids
    .map((id) => paginas.get(id))
    .filter(Boolean)
    .map((p) => ({
      id: p.id,
      user_id: Sy.user.id,
      caderno_id: p.cadernoId,
      dados: p,
      atualizado_em: p.atualizadoEm,
      apagado: !!p.apagado
    }));
  try {
    for (let i = 0; i < linhas.length; i += 20) {
      const { error } = await Sy.cli.from('paginas').upsert(linhas.slice(i, i + 20));
      if (error) throw error;
    }
    ids.forEach((id) => sujas.delete(id));
    guardarSujas();
  } catch (e) {
    setTimeout(agendarEnvio, 20000);
  }
  enviando = false;
}
// puxa do Supabase as páginas que mudaram em outro aparelho e junta com as daqui
async function sincronizar() {
  const Sy = Sync;
  if (!pronto || !Sy.cli || !Sy.user) return;
  try {
    const { data, error } = await Sy.cli
      .from('paginas')
      .select('id, dados, atualizado_em')
      .eq('user_id', Sy.user.id)
      .gt('atualizado_em', Math.max(0, ultimoPull - 10 * 60 * 1000));
    if (error) throw error;
    let mudou = false,
      maior = ultimoPull;
    (data || []).forEach((linha) => {
      const local = paginas.get(linha.id);
      maior = Math.max(maior, Number(linha.atualizado_em) || 0);
      if (!local || (Number(linha.atualizado_em) > local.atualizadoEm && !sujas.has(linha.id))) {
        if (editando && editando.id === linha.id) return;
        paginas.set(linha.id, linha.dados);
        idbPut('paginas', linha.dados);
        mudou = true;
      }
    });
    ultimoPull = maior;
    idbPut('meta', { k: 'ultimoPull', v: ultimoPull });
    if (mudou && rota() === 'cadernos' && !editando) render();
  } catch (e) {
    /* tenta depois */
  }
  enviar();
}
