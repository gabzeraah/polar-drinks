import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY, WHATSAPP_NUMBER } from './config.js';

const grid = document.querySelector('#drink-grid');
const empty = document.querySelector('#empty-note');
document.querySelector('#year').textContent = new Date().getFullYear();
let drinks = [];
let category = 'Todos';

function money(value){ return Number(value).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}); }
function waLink(drink){
  const msg = `Olá! Quero pedir o drink ${drink.name}.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}
function render(){
  const shown = drinks.filter(d => d.active !== false && (category === 'Todos' || d.category === category));
  grid.innerHTML = '';
  empty.hidden = shown.length > 0;
  if(!shown.length){ grid.innerHTML = '<div class="loading-card">Nosso cardápio está sendo preparado. Volte em breve!</div>'; return; }
  shown.forEach(d => {
    const card = document.createElement('article');
    card.className = 'drink-card';
    const photo = d.photo_url ? `<img class="drink-photo" src="${d.photo_url}" alt="${escapeHtml(d.name)}" loading="lazy">` : '<div class="photo-placeholder">🍹</div>';
    card.innerHTML = `${photo}<div class="drink-info"><div class="drink-top"><h3>${escapeHtml(d.name)}</h3><span class="price">${money(d.price)}</span></div><span class="category-tag">${escapeHtml(d.category || 'Drink')}</span><p class="ingredients">${escapeHtml(d.ingredients)}</p><a class="order-btn" href="${waLink(d)}" target="_blank" rel="noopener">PEDIR PELO WHATSAPP ↗</a></div>`;
    grid.appendChild(card);
  });
}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
document.querySelectorAll('.filter').forEach(btn => btn.addEventListener('click',()=>{
  document.querySelector('.filter.active')?.classList.remove('active');
  btn.classList.add('active'); category=btn.dataset.category; render();
}));

if(!SUPABASE_URL || !SUPABASE_ANON_KEY){
  grid.innerHTML = '<div class="loading-card">Catálogo pronto para receber seus produtos. Configure o Supabase seguindo o arquivo LEIA-ME.txt.</div>';
}else{
  const supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  const {data,error}=await supabase.from('drinks').select('*').eq('active',true).order('created_at',{ascending:false});
  if(error){grid.innerHTML='<div class="loading-card">Não foi possível carregar o cardápio agora. Tente novamente mais tarde.</div>';console.error(error);}
  else{drinks=data||[];render();}
}
