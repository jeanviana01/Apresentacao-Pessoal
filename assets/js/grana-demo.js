const $=id=>document.getElementById(id),now=new Date(),period=new Date(now.getFullYear(),now.getMonth(),1),key=()=>period.getFullYear()*12+period.getMonth(),start=key(),nav=['Início','Registrar','Dashboard','Histórico'],dialog=document.querySelector('dialog');
let page=0,previous=0,hidden=false,kind,theme=0;
const rows=[['Recebi','Salário',350000],['Gastei','Aluguel',110000],['Gastei','Mercado',37550],['Gastei','Transporte',11500],['Conta','Internet',9990]].map(([type,name,cents])=>({type,name,cents,m:start}));
const themes=[['Preto e vermelho','#ff394f','#990021'],['Verde e preto','#34efae','#006343'],['Azul e preto','#6fbfff','#143395'],['Preto e dourado','#ffd37a','#734410'],['Roxo gradiente','#cd97ff','#581394'],['Preto, branco e dourado','#edd093','#574832'],['Laranja vulcânico','#ff8331','#962406'],['Turquesa polar','#30eee0','#006172'],['Rosa neon','#ff67aa','#910450'],['Verde-limão','#bded31','#3c5c02'],['Prata e grafite','#afbdce','#414e61']];
for(let i=0;i<12;i++)$('month').add(new Option(new Date(2026,i,1).toLocaleString('pt-BR',{month:'long'}),i));
for(let i=2010;i<=2100;i++)$('year').add(new Option(i,i));
function money(v){return hidden?'••••':(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}
function go(p,msg=''){page=p;$('feedback').textContent=msg;render();document.querySelector('section').scrollTop=0}
function render(){
 $('month').value=period.getMonth();$('year').value=period.getFullYear();
 $('prev').disabled=key()<=24120;$('next').disabled=key()>=25211;
 const list=rows.filter(r=>r.m===key()).reverse(),sum=t=>list.reduce((a,r)=>a+(r.type===t?r.cents:0),0),inc=sum('Recebi'),out=sum('Gastei')+sum('Cartão'),bills=list.filter(r=>r.type==='Conta');
 const balance='<div class="balance">Saldo do mês<output>'+money(inc-out)+'</output><small>Saldo restante</small><div class="line"><div>↙ Entradas<b>'+money(inc)+'</b></div><div>↗ Saídas<b>'+money(out)+'</b></div></div></div>';
 const actions='<div class="grid">'+['Recebi','Gastei','Cartão','Minhas contas','＋ Agendar conta','Ver gastos'].map((v,i)=>'<button data-action="'+i+'" class="'+(i<2?'hot':'')+'">'+(i<4?'<span>'+['↙','↗','▣','☷'][i]+'</span>':'')+v+'</button>').join('')+'</div>';
 const lines=items=>items.map(r=>'<div class="line row"><div>'+r.name+'<small>'+r.type+(r.date?' · '+r.date.split('-').reverse().join('/'):'')+'</small></div><b>'+money(r.cents)+'</b>'+(r.type==='Conta'?'<button data-paid="'+rows.indexOf(r)+'">Já paguei</button>':'')+'</div>').join('')||'<p>Nenhum registro neste mês.</p>';
 let html='';
 if(page===0)html=balance+actions+'<h2>Próximas contas</h2>'+(bills.length?lines(bills):'<p>Nenhuma conta pendente neste mês.</p>')+'<h2>Últimos lançamentos</h2>'+lines(list.filter(r=>r.type!=='Conta').slice(0,3));
 if(page===1)html='<h2>O que quer registrar?</h2>'+actions;
 if(page===2){html=balance+'<h2>Despesas por categoria</h2>';const groups=new Map();for(const r of list)if(['Gastei','Cartão'].includes(r.type))groups.set(r.name,(groups.get(r.name)||0)+r.cents);for(const [name,val] of groups)html+='<div class="line">'+name+'<b>'+money(val)+'</b></div>'+(hidden?'':'<progress max="'+out+'" value="'+val+'"></progress>');if(!out)html+='<p>Sem despesas neste mês.</p>'}
 if(page===3)html='<h2>Histórico do mês</h2>'+lines(list);
 if(page===4)html='<h2>Contas a pagar</h2>'+lines(bills)+'<div class="grid"><button data-action="4">Agendar conta</button><button data-action="6">Voltar</button></div>';
 if(page===5)html='<h2>Cartão de exemplo</h2><div class="balance">Limite disponível<output>'+money(200000-sum('Cartão'))+'</output>Fatura · '+money(sum('Cartão'))+'</div><div class="grid"><button data-action="7">Comprar no cartão</button><button data-action="6">Voltar</button></div>';
 if(page===6)html='<h2>Temas</h2><div class="grid">'+themes.map(([name,c],i)=>'<button data-theme="'+i+'" aria-pressed="'+(i===theme)+'" style="border-top:6px solid '+c+'">'+name+'</button>').join('')+'</div><p>Modo simples · Simulação com dados fictícios. Não informe dados reais. Recarregue para reiniciar.</p>';
 $('view').innerHTML=html;
 document.querySelector('nav').innerHTML=nav.map((n,i)=>'<button data-page="'+i+'" '+(page===i?'aria-current="page"':'')+'>'+n+'</button>').join('');
}
$('prev').onclick=()=>{period.setMonth(period.getMonth()-1);go(page)};
$('next').onclick=()=>{period.setMonth(period.getMonth()+1);go(page)};
$('month').onchange=$('year').onchange=()=>{period.setFullYear(+$('year').value,+$('month').value,1);go(page)};
$('gear').onclick=()=>{if(page===6)go(previous);else{previous=page;go(6)}};
$('mask').onclick=()=>{hidden=!hidden;$('mask').textContent=hidden?'Mostrar valores':'Ocultar valores';go(page)};
document.addEventListener('click',e=>{
 const d=e.target.closest('button')?.dataset;if(!d)return;
 if(d.page!=null)return go(+d.page);
 if(d.theme!=null){theme=+d.theme;['--a','--b'].forEach((x,i)=>document.body.style.setProperty(x,themes[theme][i+1]));return render()}
 if(d.paid!=null){const today=new Date();period.setFullYear(today.getFullYear(),today.getMonth(),1);Object.assign(rows[+d.paid],{type:'Gastei',date:'',m:key()});return go(0,'Pagamento simulado.')}
 if(d.action==null)return;
 const a=+d.action;if([2,3,5,6].includes(a))return go(({2:5,3:4,5:3,6:0})[a]);
 kind=a===0?'Recebi':a===4?'Conta':a===7?'Cartão':'Gastei';
 $('caption').textContent=kind==='Conta'?'Agendar conta':kind;$('amount').value='';$('amount').setCustomValidity('');
 $('due').hidden=kind!=='Conta';$('date').required=kind==='Conta';$('date').value=period.getFullYear()+'-'+String(period.getMonth()+1).padStart(2,'0')+'-01';
 $('category').replaceChildren(...(a===0?['Salário','Pix','Dinheiro','Trabalho extra']:['Mercado','Aluguel','Transporte','Internet','Luz','Água','Faculdade (mensalidade)','Educação','Educação dos filhos','Saúde','Lazer','Outros']).map(x=>new Option(x,x)));
 dialog.showModal();$('amount').focus()
});
$('date').min='2010-01-01';$('date').max='2100-12-31';
$('close').onclick=()=>dialog.close();$('amount').oninput=()=>$('amount').setCustomValidity('');
dialog.querySelector('form').onsubmit=e=>{
 e.preventDefault();const str=$('amount').value.trim(),cents=Math.round(Number(str.replace(',','.'))*100);
 if(!/^\d{1,9}([.,]\d{1,2})?$/.test(str)||cents<=0||kind==='Cartão'&&cents+rows.filter(r=>r.m===key()&&r.type===kind).reduce((s,r)=>s+r.cents,0)>200000){$('amount').setCustomValidity('Confira o valor e o limite disponível.');$('amount').reportValidity();return}
 const date=kind==='Conta'?$('date').value:'';if(date)period.setFullYear(+date.slice(0,4),+date.slice(5,7)-1,1);
 rows.push({type:kind,name:$('category').value,cents,m:key(),date});dialog.close();go(kind==='Cartão'?5:0,'Simulação registrada.')
};
render()
