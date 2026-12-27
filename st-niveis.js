/* Só Tintas App — cálculo dos Níveis de Lojas e Vendedores (27/12/2026).
   Saiu de dentro do niveis.html, sem mudar a conta, para a tela de envio do Painel de Metas publicar os
   Níveis com os MESMOS arquivos do envio: Painel e Níveis deixam de ser dois passos separados
   (foi assim que o Painel ficou meses com a base de níveis velha sem ninguém notar).
   Régua única da rede: loja Ouro acima de 250 mil, Prata a partir de 150 mil; vendedor por faixa da loja, V5 só acima do valor. */
(function(g){
  function norm(s){ return String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\$/g,'').replace(/\s+/g,' ').trim(); }
  function headerRow(aoa){ for(var i=0;i<Math.min(aoa.length,20);i++){ var r=aoa[i]||[]; if(r.some(function(c){return norm(c)==='filial';})) return i; } return 0; }
  function toObjs(aoa){ var hi=headerRow(aoa); var h=(aoa[hi]||[]).map(function(c){return String(c==null?'':c).trim();}); var o=[]; for(var i=hi+1;i<aoa.length;i++){ var r=aoa[i]; if(!r||r.every(function(c){return c==null||c==='';})) continue; var e={}; for(var j=0;j<h.length;j++) e[h[j]]=r[j]; o.push(e);} return o; }
  function getBy(obj, test){ for(var k in obj){ if(test(norm(k))) return obj[k]; } return undefined; }
  function gExact(o,name){ return getBy(o,function(n){return n===name;}); }
  function gHas(o,frag){ return getBy(o,function(n){return n.indexOf(frag)>=0;}); }
  function readFile(file){ return file.arrayBuffer().then(function(buf){ var wb=XLSX.read(buf,{type:'array',cellDates:true}); var ws=wb.Sheets[wb.SheetNames[0]]; return XLSX.utils.sheet_to_json(ws,{header:1,raw:true}); }); }
  function code(f){ f=String(f||''); return f.indexOf('-')>=0? f.split('-')[0].trim() : f.trim(); }
  function numf(v){ if(typeof v==='number') return v; var n=parseFloat(String(v).replace(/[^\d.,-]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.')); return isNaN(n)?0:n; }

  /* ---------- régua e níveis ---------- */
  function tierOut(m){ return m>250000?3:(m>=150000?2:1); }
  function tierJul(m){ return m>180000?3:(m>=100000?2:1); }
  var FA={3:[50000,70000,100000,150000],2:[40000,60000,90000,110000],1:[30000,50000,65000,85000]};
  function vlevel(m,t){ var c=FA[t]; return m<c[0]?1:(m<c[1]?2:(m<c[2]?3:(m<=c[3]?4:5))); }   /* 27/12/2026: V5 só ACIMA do valor, como no Painel, no Simulador e no Pix */

  var LOJAS=[];   /* lojas já publicadas (nome e supervisor); quem chama informa em calcular() */
  function mapaLoja(){ var m={}; LOJAS.forEach(function(l){ m[l.id]={n:l.n,sup:l.sup}; }); return m; }

  function calcLojas(meta){
    var sm=mapaLoja(), out=[];
    meta.forEach(function(r){
      var fil=gExact(r,'filial'); if(fil==null||String(fil).indexOf('-')<0) return;
      var id=code(fil);
      var med=numf(gHas(r,'med. 90')!=null?gHas(r,'med. 90'):gHas(r,'90 dias'));
      if(!med) return;
      var to=tierOut(med), tj=tierJul(med);
      var info=sm[id]||{n:String(fil).split('-').slice(1).join('-').trim()||id, sup:''};
      out.push({id:id,n:info.n,sup:info.sup,med:med,niv:to,niv_ant:tj,muda:to-tj});
    });
    out.sort(function(a,b){return b.med-a.med;});
    return out;
  }
  function calcVends(ind, lojas){
    var sm=mapaLoja(), tbc={}; lojas.forEach(function(l){ tbc[l.id]={to:l.niv,tj:l.niv_ant}; });
    var out=[], cargos=0, semMeta=0;
    /* 27/12/2026: quem trocou de loja não tem Méd. 90 dias na linha da loja nova; usa a da outra loja
       quando o vendedor só tem uma (mesma regra do Painel e do Pix Semanal). */
    var medFora={};
    ind.forEach(function(r){ var k=String(gExact(r,'vendedor')||'').trim(), m=numf(gHas(r,'med. 90')); if(k && m>0) medFora[k]=medFora.hasOwnProperty(k)?-1:m; });
    ind.forEach(function(r){
      var metaV=gExact(r,'meta');
      var mv=(metaV==null||metaV==='')?null:Number(metaV);
      if(mv!=null && isFinite(mv) && mv<3.5){ cargos++; return; } // gerente/assist/aux
      var fil=gExact(r,'filial'); var id=code(fil);
      var vend=gExact(r,'vendedor'); var nome=String(vend||''); if(nome.indexOf('-')>=0) nome=nome.split('-').slice(1).join('-').trim();
      /* 23/11/2026: o INDICADORES do Solcast (layout atual, expandido) traz a linha "Total" de cada loja e quem
         vendeu na loja sem ter meta nela (meta vazia). Nível é só de quem tem meta na loja — mesma regra do Painel. */
      if(/^total$/i.test(String(vend||'').trim()) || !String(vend||'').trim()) return;
      if(mv==null || !isFinite(mv)){ semMeta++; return; }
      var med=numf(gHas(r,'med. 90'));
      if(!(med>0) && medFora[String(vend).trim()]>0) med=medFora[String(vend).trim()];
      var t=tbc[id]; if(!t) return;
      var info=sm[id]||{n:id,sup:''};
      out.push({id:id,nome:nome,loja:info.n,sup:info.sup,med:med,nivloja:t.to,
                niv:vlevel(med,t.to),niv_ant:vlevel(med,t.tj),muda:vlevel(med,t.to)-vlevel(med,t.tj)});
    });
    out.sort(function(a,b){return b.med-a.med;});
    return {vends:out,cargos:cargos,semMeta:semMeta};
  }

  /* ---------- admissões + prazos ---------- */
  var STOP={DE:1,DA:1,DO:1,DOS:1,DAS:1,E:1,SILVA:1,SANTOS:1,JUNIOR:1};
  function toks(s){ return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9 ]/g,' ').split(/\s+/).filter(function(t){return t.length>1;}); }
  function score(a,b){ var ta=toks(a),tb=toks(b),set={},inter=0,strong=0; tb.forEach(function(t){set[t]=1;}); ta.forEach(function(t){ if(set[t]){inter++; if(!STOP[t]) strong++;} }); return strong*2+inter; }
  function parseAdm(v){
    if(v instanceof Date) return v;
    var s=String(v||'').trim(); var m=s.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if(m){ var y=+m[3]; if(y<100) y+=2000; return new Date(y,(+m[2])-1,+m[1]); }
    return null;
  }
  function addM(d,n){ var y=d.getFullYear(),mo=d.getMonth()+n,day=d.getDate(); var e=new Date(y,mo,1); var last=new Date(e.getFullYear(),e.getMonth()+1,0).getDate(); return new Date(e.getFullYear(),e.getMonth(),Math.min(day,last)); }
  function mdiff(d0,d1){ return (d1.getFullYear()-d0.getFullYear())*12+(d1.getMonth()-d0.getMonth())+(d1.getDate()>=d0.getDate()?1:0); }
  function fmt(d){ return ('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+'/'+d.getFullYear(); }
  var LIM={1:9,2:15,3:27,4:39};
  function mergeAdm(vends, admObjs){
    var hoje=new Date();
    var reg=admObjs.map(function(o){
      var nome=gHas(o,'nome'); if(nome==null) nome=gHas(o,'funcion');
      var dt=gHas(o,'admiss'); if(dt==null) dt=gHas(o,'data');
      if(nome==null){ var ks=Object.keys(o); nome=o[ks[0]]; dt=o[ks[1]]; }
      return {nome:String(nome||''), dt:parseAdm(dt)};
    }).filter(function(x){return x.nome && x.dt;});
    var semData=0, comData=0;
    vends.forEach(function(v){
      var best=null,bs=0;
      reg.forEach(function(r){ var s=score(v.nome,r.nome); if(s>bs){bs=s;best=r;} });
      if(!best || bs<2){ v.adm=null; v.sit='SEMDATA'; semData++; return; }
      comData++;
      var adm=best.dt, ten=mdiff(adm,hoje), postT=ten-3;
      var esp = postT<0?0:(postT>=36?4:(postT>=24?3:(postT>=12?2:(postT>=6?1:0))));
      var sit = ten<3?'TREINO':(esp===0?'EM DIA':(v.niv>esp?'ADIANTADO':(v.niv===esp?'EM DIA':'ATRASADO')));
      var alvo=Math.min(v.niv+1,5), prazo='', prazotxt='';
      if(v.niv>=5){ prazotxt='Topo (V5)'; }
      else if(alvo===5){ var abre=addM(adm,39); prazo=fmt(abre); prazotxt='V5 a partir de '+prazo+' (36+)'; }
      else { var dl=addM(adm,LIM[alvo]); prazo=fmt(dl); prazotxt='V'+alvo+' até '+prazo+((dl<hoje && v.niv<alvo)?' ⚠':''); }
      var anos=Math.floor(ten/12), mes=ten%12;
      v.adm=fmt(adm); v.ten=ten; v.tcasa=(anos?anos+'a '+mes+'m':mes+'m');
      v.esp=esp; v.sit=sit; v.alvo=alvo; v.prazo=prazo; v.prazotxt=prazotxt;
    });
    return {semData:semData, comData:comData};
  }

  /* A Méd. 90 dias é sempre apurada até o último mês FECHADO: o rótulo sugerido é o mês anterior ao de hoje. */
  function mesFechadoSugerido(){
    var M=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
    var d=(g.STHora&&g.STHora.data?g.STHora.data():new Date());
    var m=d.getMonth()-1, a=d.getFullYear();
    if(m<0){ m=11; a--; }
    return M[m]+'/'+a;
  }
  /* meta, ind, adm: linhas já lidas (toObjs); adm pode ser null → mantém as datas de admissão já publicadas (nada é apagado). */
  function calcular(meta, ind, adm, pubLojas, pubVends){
    LOJAS=pubLojas||[];
    var L=calcLojas(meta); if(!L.length) throw new Error('Não encontrei lojas (coluna Filial / $ Méd. 90 dias).');
    var cv=calcVends(ind, L), V=cv.vends, admInfo={semData:V.length, comData:0};
    if(adm){ admInfo=mergeAdm(V, adm); }
    else {
      var ant=(pubVends||[]).filter(function(x){ return x&&x.adm; }).map(function(x){ return {nome:x.nome, admissao:x.adm}; });
      if(ant.length){ admInfo=mergeAdm(V, ant); admInfo.mantidas=true; }
      else V.forEach(function(v){ v.sit='SEMDATA'; v.adm=null; });
    }
    return {LOJAS:L, VENDS:V, cargos:cv.cargos, semMeta:cv.semMeta, admInfo:admInfo};
  }
  var XLSX_URL='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  function carregarXLSX(){ if(g.XLSX) return Promise.resolve();
    return new Promise(function(ok,erro){ var s=document.createElement('script'); s.src=XLSX_URL; s.onload=function(){ g.XLSX?ok():erro(new Error('leitor de planilhas não carregou')); }; s.onerror=function(){ erro(new Error('sem conexão para ler as planilhas')); }; document.head.appendChild(s); }); }
  function linhasB64(b64){ var wb=g.XLSX.read(b64,{type:'base64',cellDates:true}); return toObjs(g.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:null})); }
  /* Chamado pelo painel.html depois de um envio do mês em andamento que deu certo. upk = [{nome,b64}] do próprio envio.
     Devolve o texto que entra no aviso do envio; só publica com 30 lojas e de 50 a 90 vendedores (mesma trava da rotina). */
  function publicarDoPainel(upk){
    var fm=(upk||[]).filter(function(a){ return /^META\b/i.test(a.nome)&&!/EUCATEX/i.test(a.nome)&&/\.xlsx?$/i.test(a.nome); })[0];
    var fi=(upk||[]).filter(function(a){ return /INDICADORES/i.test(a.nome)&&/\.xlsx?$/i.test(a.nome); })[0];
    if(!fm||!fi) return Promise.resolve('NIVEIS: não publicados (este envio não trouxe META e INDICADORES)');
    if(!g.STDados) return Promise.reject(new Error('sem a biblioteca de dados do app'));
    return carregarXLSX().then(function(){ return g.STDados.chamar('niveis').catch(function(){ return null; }); }).then(function(j){
      var pub=(j&&j.ok&&j.data)||{}, r=calcular(linhasB64(fm.b64), linhasB64(fi.b64), null, pub.LOJAS, pub.VENDS);
      if(r.LOJAS.length!==30||r.VENDS.length<50||r.VENDS.length>90) throw new Error(r.LOJAS.length+' lojas e '+r.VENDS.length+' vendedores, fora do esperado (30 lojas, 50 a 90 vendedores)');
      var mes=mesFechadoSugerido();
      return g.STDados.chamar('publicarNiveis',{data:{LOJAS:r.LOJAS,VENDS:r.VENDS,MES:mes}}).then(function(k){
        if(!k||!k.ok) throw new Error((k&&k.erro)||'o servidor não confirmou');
        return 'NIVEIS: publicados junto com o Painel ('+r.LOJAS.length+' lojas, '+r.VENDS.length+' vendedores, base '+mes+')'; });
    });
  }
  g.STNiveis={norm:norm,toObjs:toObjs,readFile:readFile,calcLojas:calcLojas,calcVends:calcVends,mergeAdm:mergeAdm,vlevel:vlevel,tierOut:tierOut,
    calcular:calcular,mesFechadoSugerido:mesFechadoSugerido,linhasB64:linhasB64,publicarDoPainel:publicarDoPainel};
})(typeof window!=='undefined'?window:globalThis);
