(() => {
  const key = 'pricewatch.website.products.v1';
  const seed = [
    {id:'w-oat',name:'Oat Milk, Original (64 oz)',store:'Kroger',price:3.49,target:2.99,previous:3.79,history:[3.99,3.79,3.79,3.49,3.49,3.69,3.49],emoji:'🥛',tone:''},
    {id:'w-head',name:'Wireless Headphones',store:'Target',price:49.99,target:39.99,previous:54.99,history:[59.99,59.99,54.99,49.99,54.99,49.99,49.99],emoji:'🎧',tone:'pink'},
    {id:'w-coffee',name:'Ground Coffee (12 oz)',store:'Walmart',price:8.97,target:7.5,previous:9.28,history:[9.48,9.48,8.97,8.97,9.28,8.97,8.97],emoji:'☕',tone:'orange'},
  ];
  let products;
  try { products = JSON.parse(localStorage.getItem(key)) || seed; } catch { products = seed; }
  let activeFilter = 'All', activeView = 'watchlist', toastTimer;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dollars = n => `$${Number(n).toFixed(2)}`;
  const save = () => { try { localStorage.setItem(key, JSON.stringify(products)); } catch {} };
  function toast(message) { const el=$('#toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),2600); }
  function chart(values) {
    if (!values || values.length < 2) return '<div class="product-meta">History starts after a check</div>';
    const w=142,h=37,p=3,min=Math.min(...values),max=Math.max(...values),range=max-min||1;
    const pts=values.slice(-8).map((v,i,a)=>`${p+i*((w-p*2)/(a.length-1))},${h-p-(v-min)/(range)*(h-p*2)}`).join(' ');
    const last=pts.split(' ').at(-1).split(',');
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="Price history chart"><polyline points="${pts}" fill="none" stroke="#b7d8c1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${last[0]}" cy="${last[1]}" r="3" fill="#27764c"/></svg>`;
  }
  function render() {
    const search=$('#search').value.trim().toLowerCase();
    const isDeals=activeView==='deals';
    const rows=products.filter(p=>(activeFilter==='All'||p.store===activeFilter)&&(!isDeals||p.price<=p.target)&&p.name.toLowerCase().includes(search));
    $('#product-list').innerHTML=rows.map(p=>{
      const drop=p.price<=p.target;
      return `<article class="product-row" data-id="${esc(p.id)}"><div class="product-info"><div class="product-thumb ${esc(p.tone||'')}">${esc(p.emoji||'📦')}</div><div class="product-copy"><div class="product-name">${esc(p.name)}</div><div class="product-meta">${esc(p.store)} · Updated ${esc(p.checkedAt||'Today')}${drop?'<span class="drop-badge">↘ Target reached</span>':''}</div></div></div><div class="price-cell"><div class="cell-label">CURRENT PRICE</div><div class="current-price">${p.price>0?dollars(p.price):'—'}</div><div class="last-price">${p.previous>0?`Was ${dollars(p.previous)}`:'No live price yet'}</div></div><div class="target-cell"><div><div class="cell-label">YOUR TARGET</div><div class="target-value">${dollars(p.target)}</div></div><div class="target-status ${drop?'good':''}">${drop?'At your target':'Alert below target'}</div></div><div class="chart-cell">${chart(p.history)}</div><button class="row-action" data-check="${esc(p.id)}">Demo check</button></article>`;
    }).join('');
    $('#product-list').classList.toggle('hidden',rows.length===0); $('#empty').classList.toggle('hidden',rows.length>0);
    $('#nav-count').textContent=products.length; $('#all-count').textContent=products.length; $('#stat-products').textContent=products.length;
    $('#stat-drops').textContent=products.filter(p=>p.price<=p.target).length;
    $('#stat-savings').textContent=dollars(products.filter(p=>p.price<=p.target).reduce((sum,p)=>sum+Math.max(0,p.previous-p.price),0));
    for(const store of ['Kroger','Target','Walmart']) $(`#count-${store}`).textContent=products.filter(p=>p.store===store).length;
  }
  function openModal(){ $('#modal-backdrop').classList.remove('hidden'); $('#product-name').focus(); }
  function closeModal(){ $('#modal-backdrop').classList.add('hidden'); $('#product-form').reset(); }
  function check(id) {
    const p=products.find(x=>x.id===id); if(!p)return;
    p.previous=p.price||p.target+0.5; p.price=Math.max(.5,Math.round(((p.price||p.target+.75)*.88)*100)/100);
    p.history=[...(p.history||[]),p.price].slice(-12); p.checkedAt='Just now'; save(); render();
    toast(p.price<=p.target?`${p.name} dropped to ${dollars(p.price)} at ${p.store}.`:`Demo check: ${dollars(p.price)} at ${p.store}.`);
  }
  $('#add-open').addEventListener('click',openModal); $('#empty-add').addEventListener('click',openModal);
  $('#modal-close').addEventListener('click',closeModal); $('#cancel-add').addEventListener('click',closeModal);
  $('#modal-backdrop').addEventListener('click',e=>{if(e.target.id==='modal-backdrop')closeModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});
  $('#product-form').addEventListener('submit',e=>{e.preventDefault();const name=$('#product-name').value.trim(),target=Number($('#product-target').value),store=$('#product-store').value;if(!name||!Number.isFinite(target)||target<=0)return;products.unshift({id:`${Date.now()}`,name,store,price:0,target,previous:0,history:[],emoji:'📦',tone:'',checkedAt:'Not checked'});save();activeFilter='All';activeView='watchlist';setActiveNav();closeModal();render();toast('Added to your watchlist.');});
  $('#product-list').addEventListener('click',e=>{const button=e.target.closest('[data-check]');if(button)check(button.dataset.check);});
  $('#check-all').addEventListener('click',()=>{const ids=products.map(p=>p.id);ids.forEach((id,i)=>setTimeout(()=>check(id),i*180));});
  $('#search').addEventListener('input',render);
  $('#filters').addEventListener('click',e=>{const button=e.target.closest('[data-filter]');if(!button)return;activeFilter=button.dataset.filter;document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b===button));render();});
  function setActiveNav(){document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active',n.dataset.view===activeView||n.dataset.store===activeFilter));}
  document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{activeView=button.dataset.view;activeFilter='All';$('#heading').innerHTML=activeView==='deals'?'Price drops<span class="period">.</span>':'My watchlist<span class="period">.</span>';$('#crumb').textContent=activeView==='deals'?'Price drops':'My watchlist';$('#subheading').textContent=activeView==='deals'?'Products at or below your target price.':'Keep an eye on the things you want. We’ll help you catch a better price.';$('#list-title').textContent=activeView==='deals'?'Products at your target':'Your products';document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter==='All'));setActiveNav();render();}));
  document.querySelectorAll('[data-store]').forEach(button=>button.addEventListener('click',()=>{activeFilter=button.dataset.store;activeView='watchlist';$('#heading').innerHTML=`${esc(activeFilter)}<span class="period">.</span>`;$('#crumb').textContent=activeFilter;$('#list-title').textContent=`${esc(activeFilter)} products`;setActiveNav();document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===activeFilter));render();}));
  render();
})();
