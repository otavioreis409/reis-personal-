(() => {
  const modal = document.getElementById('modalBuscaEx');
  if(!modal) return;

  const instalarControles = () => {
    const botaoAdicionar = modal.querySelector('#btnAddExBib');
    if(botaoAdicionar && !modal.querySelector('#btnImportarExercicios')){
      const botaoImportar = document.createElement('button');
      botaoImportar.type = 'button';
      botaoImportar.id = 'btnImportarExercicios';
      botaoImportar.className = 'btn s g';
      botaoImportar.style.cssText = 'width:100%; margin-bottom:10px';
      botaoImportar.textContent = '📥 Acrescentar exercícios do catálogo';
      botaoImportar.addEventListener('click', window.importarExerciciosDoProjeto);
      botaoAdicionar.insertAdjacentElement('afterend', botaoImportar);
    }

    const filtros = modal.querySelector('.muscle-chips-container');
    if(filtros && !filtros.querySelector('[data-g="Outros"]')){
      const botaoOutros = document.createElement('button');
      botaoOutros.type = 'button';
      botaoOutros.className = 'muscle-chip';
      botaoOutros.dataset.g = 'Outros';
      botaoOutros.textContent = 'Outros';
      botaoOutros.addEventListener('click', () => window.selecionarMusculoFiltro('Outros'));
      filtros.appendChild(botaoOutros);
    }
  };

  new MutationObserver(instalarControles).observe(modal, { childList: true, subtree: true });
  instalarControles();

  window.importarExerciciosDoProjeto = async function(){
    if(!isLoaded){ alert('O app ainda não terminou de carregar os dados. Aguarde e tente novamente.'); return; }
    if(!coachView){ alert('A importação está disponível somente no painel do treinador.'); return; }

    let registros;
    try {
      const urlCatalogo = new URL('banco-exercicios/exercicios.json', document.baseURI);
      const resposta = await fetch(urlCatalogo);
      if(!resposta.ok) throw new Error('arquivo indisponível');
      const dados = await resposta.json();
      const biblioteca = dados && dados.biblioteca;
      if(Array.isArray(biblioteca)) registros = biblioteca;
      else if(biblioteca && typeof biblioteca === 'object') registros = Object.values(biblioteca);
      else if(Array.isArray(dados)) registros = dados;
      else throw new Error('formato');
    } catch(e){
      alert('Não consegui carregar a lista de exercícios do projeto. Verifique se a versão atualizada do app foi publicada e tente novamente.');
      return;
    }

    const gruposPermitidos = new Set(GRUPOS_EX.filter(g => g !== 'Todos'));
    gruposPermitidos.add('Outros');
    const vistos = new Set(BANCO_EXER.map(x => slugify(x.n)));
    const novos = {};
    let ignorados = 0;
    registros.forEach(x => {
      const nome = String(x && (x.n || x.nome || x.name) || '').trim();
      const chave = slugify(nome);
      if(!chave || vistos.has(chave)){ ignorados++; return; }
      vistos.add(chave);
      const grupo = String(x.m || x.grupoMuscular || x.grupo || 'Outros').trim();
      novos[chave] = { n: nome, m: gruposPermitidos.has(grupo) ? grupo : 'Outros', v: String(x.v || x.video || '') };
    });

    const quantidade = Object.keys(novos).length;
    if(!quantidade){ alert('Nenhum exercício novo foi encontrado. Os nomes do arquivo já estão no banco ou o formato não contém exercícios reconhecíveis.'); return; }
    if(!confirm(`Encontrei ${quantidade} exercício(s) novo(s) e ${ignorados} repetido(s) ou inválido(s). Quer acrescentar os novos ao banco agora?`)) return;

    try {
      const referencia = db.collection('app').doc('reis_db');
      const resultado = await db.runTransaction(async transacao => {
        const documento = await transacao.get(referencia);
        if(!documento.exists) throw new Error('Documento principal não encontrado.');
        const bibliotecaAtualizada = { ...((documento.data() || {}).biblioteca || {}) };
        let adicionados = 0;
        Object.entries(novos).forEach(([chave, item]) => {
          if(bibliotecaAtualizada[chave]) return;
          bibliotecaAtualizada[chave] = item;
          adicionados++;
        });
        if(adicionados) transacao.update(referencia, { biblioteca: bibliotecaAtualizada });
        return { biblioteca: bibliotecaAtualizada, adicionados };
      });
      D.biblioteca = resultado.biblioteca;
      montarBanco();
      atualizarListaBusca();
      if(!resultado.adicionados){ alert('Os exercícios já estavam no banco. Nenhum dado foi alterado.'); return; }
      alert(`${resultado.adicionados} exercício(s) foram acrescentados ao banco. ${ignorados + quantidade - resultado.adicionados} repetido(s) ou já existentes foram ignorados.`);
    } catch(e){
      console.error('Erro ao importar exercícios', e);
      alert('Não foi possível salvar os exercícios no Firebase. Nada foi acrescentado. Verifique sua conexão e as regras de acesso e tente novamente.');
    }
  };
})();
