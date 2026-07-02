// ===================== DATA =====================
let menuData = [
  {id:'M01',name:'Cơm gà xối mỡ',price:65000,cat:'com',emoji:'🍗',available:true,desc:'Cơm trắng gà chiên giòn'},
  {id:'M02',name:'Cơm sườn nướng',price:70000,cat:'com',emoji:'🥩',available:true,desc:'Sườn heo nướng than'},
  {id:'M03',name:'Cơm bò lúc lắc',price:85000,cat:'com',emoji:'🥗',available:true,desc:'Thăn bò xào tỏi tiêu'},
  {id:'M04',name:'Cơm cá kho tộ',price:60000,cat:'com',emoji:'🐟',available:false,desc:'Cá thu kho tiêu đậm đà'},
  {id:'M05',name:'Phở bò tái chín',price:55000,cat:'pho',emoji:'🍜',available:true,desc:'Phở Nam Định truyền thống'},
  {id:'M06',name:'Bún bò Huế',price:55000,cat:'pho',emoji:'🍲',available:true,desc:'Sả ớt đặc trưng xứ Huế'},
  {id:'M07',name:'Bún riêu cua',price:50000,cat:'pho',emoji:'🦀',available:true,desc:'Cua đồng tươi thơm ngon'},
  {id:'M08',name:'Phở gà',price:50000,cat:'pho',emoji:'🐔',available:false,desc:'Gà ta nước dùng trong'},
  {id:'M09',name:'Nước dừa tươi',price:20000,cat:'nuoc',emoji:'🥥',available:true,desc:'Dừa Bến Tre mát lạnh'},
  {id:'M10',name:'Cà phê đen đá',price:18000,cat:'nuoc',emoji:'☕',available:true,desc:'Arabica rang mộc'},
  {id:'M11',name:'Sinh tố xoài',price:35000,cat:'nuoc',emoji:'🥭',available:true,desc:'Xoài Cát Chu nguyên chất'},
  {id:'M12',name:'Trà đào cam sả',price:30000,cat:'nuoc',emoji:'🍑',available:true,desc:'Đào tươi thơm mát'},
  {id:'M13',name:'Chè thập cẩm',price:25000,cat:'trang-mieng',emoji:'🍮',available:true,desc:'8 loại topping phong phú'},
  {id:'M14',name:'Kem dừa nướng',price:30000,cat:'trang-mieng',emoji:'🍦',available:true,desc:'Kem vanilla dừa nướng'},
  {id:'M15',name:'Bánh flan caramel',price:25000,cat:'trang-mieng',emoji:'🍯',available:true,desc:'Flan trứng thơm béo'},
];

let menuStatus = {}; // track availability changes from kitchen
menuData.forEach(m => menuStatus[m.id] = m.available);

let cart = {}; // {itemId: qty}
let currentTable = '';
let orders = []; // all submitted orders
let payments = []; // paid invoices
let orderCounter = 1000;
let apiConnected = false;

// ===================== UTILS =====================
function fmt(n){return n.toLocaleString('vi-VN')+'đ'}
function now(){return new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}
function nowFull(){return new Date().toLocaleString('vi-VN')}
function showToast(msg,type=''){
  const el=document.createElement('div');
  el.className='toast '+(type||'');
  el.textContent=msg;
  document.getElementById('toasts').appendChild(el);
  setTimeout(()=>{el.style.animation='toastOut .3s forwards';setTimeout(()=>el.remove(),300)},2800);
}
function openModal(id){document.getElementById(id).classList.add('open')}
function closeModal(id){document.getElementById(id).classList.remove('open')}
function switchView(name, button){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t=>t.classList.remove('active'));
  document.getElementById('view-'+name).classList.add('active');
  button.classList.add('active');
  if(name==='kitchen')renderKitchen();
  if(name==='cashier')renderCashier();
  if(name==='website')renderWebMenu('all');
}

async function fetchMenuData(){
  try{
    const res=await fetch('/api/menu');
    if(!res.ok)throw new Error(`HTTP ${res.status}`);
    const data=await res.json();
    if(Array.isArray(data) && data.length){
      menuData.length=0;
      menuData.push(...data.map(m=>({
        id:m.id,
        name:m.name,
        price:m.price,
        cat:m.category||m.cat||'all',
        emoji:m.emoji||'🍽️',
        available:!!m.available,
        desc:m.description||m.desc||''
      })));
      menuStatus = {};
      menuData.forEach(m=>menuStatus[m.id]=m.available);
      apiConnected=true;
      showToast('Đã kết nối menu từ server','success');
      return;
    }
  }catch(err){
    console.warn('Không thể tải menu từ API:',err);
  }
  showToast('Không kết nối được API menu, dùng dữ liệu cục bộ','error');
}

async function initApp(){
  await fetchMenuData();
  renderMenu();
  renderWebMenu('all');
}

// ===================== CUSTOMER =====================
function selectTable(val){
  currentTable=val;
  cart={};
  if(val){
    document.getElementById('customer-banner').textContent=`Đang đặt món tại: ${val}`;
    document.getElementById('btn-track').style.display='';
    showToast(`Đã chọn ${val}. Bắt đầu chọn món!`,'success');
  } else {
    document.getElementById('customer-banner').textContent='Chọn bàn để bắt đầu đặt món';
    document.getElementById('btn-track').style.display='none';
  }
  renderCart();
  renderMenu('all');
}

let currentCat='all', searchQ='';
function filterCat(cat,el){
  currentCat=cat;
  document.querySelectorAll('#cat-tabs .cat-tab').forEach(b=>b.classList.remove('active'));
  el.classList.add('active');
  renderMenu();
}
function searchMenu(q){searchQ=q.toLowerCase();renderMenu();}

function getMenuItems(){
  return menuData.filter(m=>{
    const inCat=currentCat==='all'||m.cat===currentCat;
    const inSearch=!searchQ||m.name.toLowerCase().includes(searchQ);
    return inCat&&inSearch;
  });
}

function renderMenu(){
  const grid=document.getElementById('menu-grid');
  const items=getMenuItems();
  const avail=id=>menuStatus[id]!==undefined?menuStatus[id]:menuData.find(m=>m.id===id)?.available;
  grid.innerHTML=items.map(m=>{
    const isAvail=avail(m.id);
    const qty=cart[m.id]||0;
    return `<div class="menu-item${!isAvail?' out-of-stock':''}">
      <div class="menu-item-img">${m.emoji}${!isAvail?'<span style="position:absolute;top:8px;right:8px;background:#DC2626;color:#fff;font-size:.7rem;font-weight:700;padding:2px 8px;border-radius:99px">Hết món</span>':''}</div>
      <div class="menu-item-body">
        <div class="menu-item-name">${m.name}</div>
        <div class="menu-item-price">${fmt(m.price)}</div>
      </div>
      <div class="menu-item-actions">
        ${isAvail&&currentTable?`
          <div class="qty-ctrl">
            <button class="qty-btn" onclick="updateCart('${m.id}',-1)">−</button>
            <span class="qty-val">${qty}</span>
            <button class="qty-btn" onclick="updateCart('${m.id}',1)">+</button>
          </div>
          ${qty>0?`<button class="btn btn-primary btn-sm" style="margin-left:auto" onclick="updateCart('${m.id}',1)">Thêm</button>`:'<button class="btn btn-sm" style="margin-left:auto" onclick="updateCart(\''+m.id+'\',1)">Chọn</button>'}
        `:`<span style="font-size:.8rem;color:var(--gray-400)">${!currentTable?'Chọn bàn trước':'Hết món'}</span>`}
      </div>
    </div>`;
  }).join('');
}

function updateCart(id,delta){
  if(!currentTable){showToast('Vui lòng chọn bàn trước!','error');return;}
  const item=menuData.find(m=>m.id===id);
  if(!item)return;
  cart[id]=(cart[id]||0)+delta;
  if(cart[id]<=0)delete cart[id];
  renderCart();
  renderMenu();
}

function renderCart(){
  const items=Object.keys(cart);
  const count=items.reduce((s,id)=>s+cart[id],0);
  const total=items.reduce((s,id)=>{const m=menuData.find(x=>x.id===id);return s+(m?m.price*cart[id]:0);},0);
  const badge=document.getElementById('cart-count');
  badge.style.display=count>0?'':'none';
  badge.textContent=count;
  const cartDiv=document.getElementById('cart-items');
  const footer=document.getElementById('cart-footer');
  if(items.length===0){
    cartDiv.innerHTML='<div class="empty-state"><p>Chưa có món nào<br><small>Chọn món từ menu</small></p></div>';
    footer.style.display='none';
  } else {
    cartDiv.innerHTML=items.map(id=>{
      const m=menuData.find(x=>x.id===id);
      return `<div class="cart-item">
        <span style="font-size:1.2rem">${m.emoji}</span>
        <span class="cart-item-name">${m.name}</span>
        <span class="cart-item-qty">${cart[id]}</span>
        <span class="cart-item-price">${fmt(m.price*cart[id])}</span>
        <button class="btn btn-icon" style="color:var(--gray-400)" onclick="removeFromCart('${id}')">🗑</button>
      </div>`;
    }).join('');
    footer.style.display='';
    document.getElementById('cart-total-display').textContent=fmt(total);
  }
}

function removeFromCart(id){delete cart[id];renderCart();renderMenu();}

function confirmOrder(){
  if(!currentTable){showToast('Vui lòng chọn bàn!','error');return;}
  const items=Object.keys(cart);
  if(!items.length){showToast('Giỏ hàng trống!','error');return;}
  const total=items.reduce((s,id)=>{const m=menuData.find(x=>x.id===id);return s+(m?m.price*cart[id]:0);},0);
  document.getElementById('confirm-items').innerHTML=`
    ${items.map(id=>{const m=menuData.find(x=>x.id===id);return `
      <div class="cart-item">
        <span style="font-size:1.1rem">${m.emoji}</span>
        <span class="cart-item-name">${m.name}</span>
        <span class="cart-item-qty">${cart[id]}</span>
        <span class="cart-item-price">${fmt(m.price*cart[id])}</span>
      </div>`;}).join('')}
    <div class="cart-total"><span class="cart-total-label">Tổng cộng</span><span class="cart-total-val">${fmt(total)}</span></div>
  `;
  document.getElementById('order-note').value='';
  openModal('modal-confirm');
}

async function submitOrder(){
  const items=Object.keys(cart).map(id=>{
    const m=menuData.find(x=>x.id===id);
    return {id,menu_id:id,name:m.name,emoji:m.emoji,qty:cart[id],price:m.price,status:'wait'};
  });
  const total=items.reduce((s,it)=>s+it.price*it.qty,0);
  const note=document.getElementById('order-note').value;
  const order={
    id:'ORD'+(++orderCounter),
    table:currentTable,
    time:nowFull(),
    timeShort:now(),
    items,
    total,
    note,
    status:'wait', // wait | cooking | done
    paid:false
  };

  const saved = await postOrder(order);
  if(!saved)return;

  orders.push(order);
  cart={};
  renderCart();
  renderMenu();
  closeModal('modal-confirm');
  showToast('Đã gửi đơn xuống bếp thành công! 🎉','success');
  updateKitchenBadge();
}

async function postOrder(order){
  try{
    const res = await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(order)});
    if(!res.ok){
      const json=await res.json().catch(()=>({error:'Lỗi server'}));
      showToast(json.error||'Không thể lưu đơn hàng','error');
      return false;
    }
    return true;
  }catch(err){
    console.warn('Lỗi gửi order:',err);
    showToast('Không thể kết nối server','error');
    return false;
  }
}

function showOrderStatus(){
  if(!currentTable){showToast('Chọn bàn trước!','error');return;}
  const tableOrders=orders.filter(o=>o.table===currentTable&&!o.paid);
  const content=document.getElementById('track-content');
  if(!tableOrders.length){
    content.innerHTML='<div class="empty-state"><p>Chưa có đơn hàng nào cho bàn này</p></div>';
  } else {
    content.innerHTML=tableOrders.map(o=>{
      const steps=['wait','cooking','done'];
      const idx=steps.indexOf(o.status);
      return `<div class="card-sm" style="margin-bottom:.75rem">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:.5rem">
          <strong>${o.id}</strong>
          <small style="color:var(--gray-400)">${o.timeShort}</small>
        </div>
        <div class="status-track">
          <div class="status-step ${idx>=0?'done':''} ${idx===0?'active':''}">
            <div class="status-step-label">Chờ chế biến</div>
          </div>
          <div class="status-step ${idx>=1?'done':''} ${idx===1?'active':''}">
            <div class="status-step-label">Đang chế biến</div>
          </div>
          <div class="status-step ${idx>=2?'done':''} ${idx===2?'active':''}">
            <div class="status-step-label">Hoàn thành</div>
          </div>
        </div>
        ${o.items.map(it=>`<div style="display:flex;justify-content:space-between;font-size:.8rem;padding:.2rem 0;border-bottom:1px solid var(--gray-100);${it.status==='cancelled'?'opacity:.6':''}">
          <span>${it.status==='cancelled'?'<s>':''} ${it.emoji} ${it.name} ×${it.qty}${it.status==='cancelled'?'</s>':''}</span>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:2px">
            <span class="badge ${it.status==='wait'?'badge-wait':it.status==='cooking'?'badge-cooking':it.status==='cancelled'?'badge-cancel':'badge-done'}">${it.status==='wait'?'Chờ':it.status==='cooking'?'Đang làm':it.status==='cancelled'?'Đã hủy':'Xong'}</span>
            ${it.status==='cancelled'&&it.cancelReason?`<span style="font-size:.68rem;color:#DC2626">${it.cancelReason}</span>`:''}
          </div>
        </div>`).join('')}
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:.5rem">
          <span style="font-size:.8rem;color:var(--gray-500)">Tổng:</span>
          <strong style="color:var(--primary)">${fmt(o.total)}</strong>
        </div>
        ${o.items.filter(it=>it.status==='wait').length>0?`
        <div style="margin-top:.5rem">
          <small style="color:var(--gray-500)">Hủy món (chưa chế biến):</small>
          <div style="display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.3rem">
            ${o.items.filter(it=>it.status==='wait').map(it=>`<button class="btn btn-sm" style="color:var(--primary);border-color:var(--primary)" onclick="cancelItem('${o.id}','${it.id}')">🗑 ${it.name}</button>`).join('')}
          </div>
        </div>`:''}
      </div>`;
    }).join('');
  }
  openModal('modal-track');
}

function cancelItem(orderId,itemId){
  const order=orders.find(o=>o.id===orderId);
  if(!order)return;
  const item=order.items.find(it=>it.id===itemId);
  if(!item||item.status!=='wait'){showToast('Không thể hủy món đang chế biến!','error');return;}
  order.items=order.items.filter(it=>it.id!==itemId);
  order.total=order.items.reduce((s,it)=>s+it.price*it.qty,0);
  if(!order.items.length){orders=orders.filter(o=>o.id!==orderId);}
  showToast('Đã hủy món thành công','success');
  showOrderStatus();
  renderKitchen();
  renderCashier();
}

// ===================== KITCHEN =====================
function updateKitchenBadge(){
  const cnt=orders.filter(o=>o.status==='wait').length;
  const badge=document.getElementById('kitchen-badge');
  badge.style.display=cnt>0?'':'none';
  badge.textContent=cnt;
}

function renderKitchen(){
  const filter=document.getElementById('kitchen-filter')?.value||'all';
  let filtered=orders.filter(o=>!o.paid&&o.status!=='cancelled');
  if(filter!=='all')filtered=filtered.filter(o=>o.status===filter);

  // Stats
  const allActive=orders.filter(o=>!o.paid&&o.status!=='cancelled');
  document.getElementById('stat-wait').textContent=allActive.filter(o=>o.status==='wait').length;
  document.getElementById('stat-cooking').textContent=allActive.filter(o=>o.status==='cooking').length;
  document.getElementById('stat-done').textContent=allActive.filter(o=>o.status==='done').length;
  document.getElementById('stat-total').textContent=orders.filter(o=>o.status!=='cancelled').length;
  const totalCancelled=cancelLog.length;
  document.getElementById('stat-cancelled').textContent=totalCancelled;
  const clBadge=document.getElementById('cancel-log-count');
  clBadge.textContent=totalCancelled;
  clBadge.style.display=totalCancelled>0?'':'none';

  const container=document.getElementById('kitchen-orders');
  const empty=document.getElementById('kitchen-empty');
  if(!filtered.length){container.innerHTML='';empty.style.display='';return;}
  empty.style.display='none';
  container.innerHTML=filtered.map(o=>{
    const isUrgent=o.status==='wait';
    const activeItems=o.items.filter(it=>it.status!=='cancelled');
    return `<div class="kitchen-card${isUrgent?' urgent':''}">
      <div class="kitchen-header">
        <div>
          <div class="kitchen-table">🪑 ${o.table}</div>
          <div class="kitchen-time">${o.timeShort} · ${o.id}</div>
        </div>
        <span class="badge ${o.status==='wait'?'badge-wait':o.status==='cooking'?'badge-cooking':'badge-done'}">${o.status==='wait'?'⏳ Chờ':o.status==='cooking'?'🔥 Đang làm':'✅ Xong'}</span>
      </div>
      <ul class="kitchen-items">
        ${o.items.map(it=>`<li class="${it.status==='cancelled'?'item-cancelled':''}">
          <span>${it.emoji} ${it.name} <strong>×${it.qty}</strong>${it.status==='cancelled'?` <span style="font-size:.72rem;color:#DC2626;font-weight:600">[ĐÃ HỦY]</span>`:''}</span>
          <div style="display:flex;align-items:center;gap:.4rem">
            ${it.status!=='cancelled'?`<span class="badge ${it.status==='wait'?'badge-wait':it.status==='cooking'?'badge-cooking':'badge-done'}" style="cursor:pointer" onclick="cycleItemStatus('${o.id}','${it.id}')">${it.status==='wait'?'Chờ':it.status==='cooking'?'Đang làm':'Xong'}</span>
            <button style="background:none;border:none;cursor:pointer;font-size:.85rem;padding:2px 4px;border-radius:5px;color:#DC2626;line-height:1" title="Hủy món này" onclick="openCancelItemModal('${o.id}','${it.id}')">🗑</button>`
            :`<span class="badge badge-cancelled">Đã hủy</span>`}
          </div>
        </li>`).join('')}
      </ul>
      ${o.note?`<div style="font-size:.8rem;color:var(--accent);background:var(--accent-light);border-radius:6px;padding:.4rem .7rem;margin-top:.5rem">📝 ${o.note}</div>`:''}
      ${activeItems.length===0?`<div style="font-size:.8rem;color:#DC2626;background:#FEF2F2;border-radius:6px;padding:.4rem .7rem;margin-top:.5rem;font-weight:600">⚠️ Tất cả món đã bị hủy</div>`:''}
      <div class="kitchen-actions">
        ${o.status==='wait'&&activeItems.length>0?`<button class="btn btn-primary btn-sm" style="flex:1" onclick="setOrderStatus('${o.id}','cooking')">🔥 Bắt đầu chế biến</button>`:''}
        ${o.status==='cooking'&&activeItems.length>0?`<button class="btn btn-success btn-sm" style="flex:1" onclick="setOrderStatus('${o.id}','done')">✅ Hoàn thành</button>`:''}
        ${o.status==='done'?`<span style="font-size:.85rem;color:var(--green);font-weight:600">✅ Đã hoàn thành — chờ thanh toán</span>`:''}
        ${activeItems.length>0?`<button class="btn btn-sm" style="color:#DC2626;border-color:#DC2626" onclick="openCancelOrderModal('${o.id}')">🗑 Hủy cả đơn</button>`:''}
      </div>
    </div>`;
  }).join('');
  updateKitchenBadge();
  renderCancelLog();
}

function setOrderStatus(orderId,status){
  const o=orders.find(x=>x.id===orderId);
  if(!o)return;
  o.status=status;
  if(status==='cooking')o.items.forEach(it=>{if(it.status==='wait')it.status='cooking';});
  if(status==='done')o.items.forEach(it=>it.status='done');
  renderKitchen();
  showToast(status==='cooking'?'Bắt đầu chế biến!':'Hoàn thành đơn hàng! ✅','success');
}

function cycleItemStatus(orderId,itemId){
  const o=orders.find(x=>x.id===orderId);
  const it=o?.items.find(i=>i.id===itemId);
  if(!it)return;
  const cycle={wait:'cooking',cooking:'done',done:'wait'};
  it.status=cycle[it.status];
  renderKitchen();
}

function filterKitchen(){renderKitchen();}

// ===================== CANCEL ITEM (KITCHEN) =====================
let cancelLog = []; // {time, orderId, table, itemName, itemEmoji, qty, reason}
let pendingCancel = null; // {orderId, itemId, isWholeOrder}

function openCancelItemModal(orderId, itemId){
  const o=orders.find(x=>x.id===orderId);
  const it=o?.items.find(i=>i.id===itemId);
  if(!it||it.status==='cancelled')return;
  pendingCancel={orderId,itemId,isWholeOrder:false};
  document.getElementById('cancel-item-info').innerHTML=`
    <div style="display:flex;gap:.75rem;align-items:center">
      <span style="font-size:1.8rem">${it.emoji}</span>
      <div>
        <div style="font-weight:700;font-size:.95rem">${it.name}</div>
        <div style="font-size:.8rem;color:var(--gray-500)">Số lượng: <strong>${it.qty}</strong> · ${o.table} · ${o.id}</div>
        <div style="font-size:.8rem;color:var(--gray-500)">Trạng thái hiện tại: <span class="badge ${it.status==='wait'?'badge-wait':'badge-cooking'}" style="font-size:.7rem">${it.status==='wait'?'Chờ chế biến':'Đang chế biến'}</span></div>
      </div>
    </div>`;
  resetCancelModal();
  openModal('modal-cancel-item');
}

function openCancelOrderModal(orderId){
  const o=orders.find(x=>x.id===orderId);
  if(!o)return;
  const activeItems=o.items.filter(it=>it.status!=='cancelled');
  pendingCancel={orderId,itemId:null,isWholeOrder:true};
  document.getElementById('cancel-item-info').innerHTML=`
    <div style="font-weight:700;font-size:.95rem;margin-bottom:.5rem">🪑 ${o.table} — ${o.id}</div>
    <div style="font-size:.8rem;color:var(--gray-500);margin-bottom:.4rem">Sẽ hủy toàn bộ <strong>${activeItems.length} món</strong> còn lại trong đơn:</div>
    <div style="display:flex;flex-wrap:wrap;gap:.35rem">
      ${activeItems.map(it=>`<span style="background:var(--gray-100);border-radius:6px;padding:.2rem .55rem;font-size:.78rem">${it.emoji} ${it.name} ×${it.qty}</span>`).join('')}
    </div>`;
  resetCancelModal();
  document.querySelector('#modal-cancel-item .modal-header h2').textContent='🗑️ Hủy toàn bộ đơn';
  openModal('modal-cancel-item');
}

function resetCancelModal(){
  document.querySelectorAll('#cancel-reason-presets input[type=radio]').forEach(r=>r.checked=false);
  document.querySelectorAll('#cancel-reason-presets label').forEach(l=>l.style.borderColor='var(--gray-200)');
  document.getElementById('cancel-reason-custom').style.display='none';
  document.getElementById('cancel-reason-custom').value='';
  document.querySelector('#modal-cancel-item .modal-header h2').textContent='🗑️ Hủy món tại bếp';
}

function selectPresetReason(labelEl, val){
  document.querySelectorAll('#cancel-reason-presets label').forEach(l=>l.style.borderColor='var(--gray-200)');
  labelEl.style.borderColor='var(--primary)';
  const customInput=document.getElementById('cancel-reason-custom');
  if(val==='__other__'){customInput.style.display='';customInput.focus();}
  else customInput.style.display='none';
}

function confirmCancelKitchenItem(){
  if(!pendingCancel)return;
  const radioVal=document.querySelector('#cancel-reason-presets input[type=radio]:checked')?.value;
  let reason='';
  if(radioVal==='__other__'){
    reason=document.getElementById('cancel-reason-custom').value.trim();
    if(!reason){showToast('Vui lòng nhập lý do hủy!','error');return;}
  } else if(radioVal){
    reason=radioVal;
  } else {
    showToast('Vui lòng chọn lý do hủy!','error');return;
  }

  const {orderId,itemId,isWholeOrder}=pendingCancel;
  const o=orders.find(x=>x.id===orderId);
  if(!o){closeModal('modal-cancel-item');return;}

  if(isWholeOrder){
    const activeItems=o.items.filter(it=>it.status!=='cancelled');
    activeItems.forEach(it=>{
      it.status='cancelled';
      it.cancelReason=reason;
      it.cancelTime=now();
      cancelLog.push({time:now(),orderId,table:o.table,itemName:it.name,itemEmoji:it.emoji,qty:it.qty,reason});
    });
    o.total=0;
    showToast(`Đã hủy toàn bộ ${activeItems.length} món trong ${orderId}`,'');
  } else {
    const it=o.items.find(i=>i.id===itemId);
    if(!it){closeModal('modal-cancel-item');return;}
    it.status='cancelled';
    it.cancelReason=reason;
    it.cancelTime=now();
    cancelLog.push({time:now(),orderId,table:o.table,itemName:it.name,itemEmoji:it.emoji,qty:it.qty,reason});
    o.total=o.items.filter(i=>i.status!=='cancelled').reduce((s,i)=>s+i.price*i.qty,0);
    showToast(`Đã hủy món "${it.name}" — Lý do: ${reason}`,'');
  }

  pendingCancel=null;
  closeModal('modal-cancel-item');
  renderKitchen();
  renderCashier();
  renderCancelLog();
}

function renderCashier(){
  renderCashierTables();
  renderPaymentHistory();
}

function renderCancelLog(){
  const list=document.getElementById('cancel-log-list');
  if(!list)return;
  if(!cancelLog.length){
    list.innerHTML='<div style="text-align:center;color:var(--gray-400);padding:1.5rem;font-size:.875rem">Chưa có món nào bị hủy hôm nay</div>';
    return;
  }
  list.innerHTML=[...cancelLog].reverse().map(entry=>`
    <div class="cancel-log-entry">
      <div class="cancel-log-dot"></div>
      <div style="flex:1">
        <div style="font-weight:600;color:var(--gray-800)">${entry.itemEmoji} ${entry.itemName} <span style="color:var(--gray-500);font-weight:400">×${entry.qty}</span></div>
        <div style="color:var(--gray-500);margin-top:.15rem">🪑 ${entry.table} · ${entry.orderId} · ${entry.time}</div>
        <div style="color:#DC2626;margin-top:.15rem;font-weight:500">Lý do: ${entry.reason}</div>
      </div>
    </div>`).join('');
}

let cancelLogVisible=false;
function toggleCancelLog(){
  cancelLogVisible=!cancelLogVisible;
  document.getElementById('cancel-log-panel').style.display=cancelLogVisible?'':'none';
  document.getElementById('btn-cancel-log').style.background=cancelLogVisible?'#FEF2F2':'';
  renderCancelLog();
}

function openMenuMgmt(){
  const content=document.getElementById('menu-mgmt-content');
  content.innerHTML=`<p style="color:var(--gray-500);font-size:.85rem;margin-bottom:1rem">Tích để đánh dấu món còn phục vụ. Bỏ tích = Hết món.</p>
    <div style="display:flex;flex-direction:column;gap:.5rem">
      ${menuData.map(m=>`<div style="display:flex;align-items:center;justify-content:space-between;padding:.65rem .85rem;border:1px solid var(--gray-200);border-radius:8px;background:${menuStatus[m.id]?'var(--green-light)':'var(--gray-50)'}">
        <span>${m.emoji} ${m.name}</span>
        <label style="display:flex;align-items:center;gap:.4rem;cursor:pointer;font-size:.8rem;color:var(--gray-600)">
          <input type="checkbox" id="ms-${m.id}" ${menuStatus[m.id]?'checked':''} onchange="previewMenuStatus('${m.id}',this.checked)">
          ${menuStatus[m.id]?'<span style="color:var(--green)">Còn món</span>':'<span style="color:#DC2626">Hết món</span>'}
        </label>
      </div>`).join('')}
    </div>`;
  openModal('modal-menu-mgmt');
}

function previewMenuStatus(id,val){
  menuStatus[id]=val;
  const row=document.getElementById('ms-'+id).closest('[style]');
  if(row){
    row.style.background=val?'var(--green-light)':'var(--gray-50)';
    row.querySelector('label span').textContent=val?'Còn món':'Hết món';
    row.querySelector('label span').style.color=val?'var(--green)':'#DC2626';
  }
}

function saveMenuStatus(){
  menuData.forEach(m=>m.available=menuStatus[m.id]);
  closeModal('modal-menu-mgmt');
  renderMenu();
  showToast('Đã cập nhật trạng thái menu!','success');
}

// ===================== CASHIER =====================
function renderCashier(){
  renderCashierTables();
  renderPaymentHistory();
  if(selectedCashierTable) selectCashierTable(selectedCashierTable);
}

function renderCashierTables(){
  const tables=['B01','B02','B03','B04','B05'];
  const container=document.getElementById('cashier-tables');
  container.innerHTML=tables.map(t=>{
    const tableOrders=orders.filter(o=>o.table===t&&!o.paid);
    const status=tableOrders.length===0?'free':tableOrders.some(o=>o.status!=='done')?'occupied':'serving';
    const total=tableOrders.reduce((s,o)=>s+o.items.filter(it=>it.status!=='cancelled').reduce((a,it)=>a+it.price*it.qty,0),0);
    return `<div class="table-card ${status}" onclick="selectCashierTable('${t}')">
      <div class="table-icon">${status==='free'?'🟢':status==='occupied'?'🔴':'🟡'}</div>
      <div class="table-num">${t}</div>
      <div class="table-status-text">${status==='free'?'Trống':status==='occupied'?'Đang gọi món':'Sẵn sàng TT'}</div>
      ${total>0?`<div style="font-size:.75rem;color:var(--gray-600);margin-top:.25rem;font-weight:600">${fmt(total)}</div>`:''}
    </div>`;
  }).join('');
}

let selectedCashierTable='';
function selectCashierTable(table){
  selectedCashierTable=table;
  renderCashierTables();
  const tableOrders=orders.filter(o=>o.table===table&&!o.paid);
  const panel=document.getElementById('invoice-panel');
  if(!tableOrders.length){
    panel.innerHTML='<div class="card-sm" style="text-align:center;color:var(--gray-400);padding:2rem">Bàn '+table+' chưa có đơn hàng</div>';
    return;
  }
  const total=tableOrders.reduce((s,o)=>s+o.items.filter(it=>it.status!=='cancelled').reduce((a,it)=>a+it.price*it.qty,0),0);
  const allItems={};
  tableOrders.forEach(o=>o.items.filter(it=>it.status!=='cancelled').forEach(it=>{
    if(allItems[it.name])allItems[it.name].qty+=it.qty;
    else allItems[it.name]={...it};
  }));
  panel.innerHTML=`<div class="invoice-box">
    <div class="invoice-title">🍽️ SELF RESTAURANT</div>
    <div class="invoice-sub">123 Phố Huế, Hà Nội · ĐT: 024 1234 5678</div>
    <hr class="invoice-divider">
    <div class="invoice-row"><span>Bàn:</span><strong>${table}</strong></div>
    <div class="invoice-row"><span>Thời gian:</span><span>${now()}</span></div>
    <div class="invoice-row"><span>Đơn số:</span><span>${tableOrders.map(o=>o.id).join(', ')}</span></div>
    <hr class="invoice-divider">
    ${Object.values(allItems).map(it=>`<div class="invoice-row">
      <span>${it.emoji} ${it.name} ×${it.qty}</span>
      <span>${fmt(it.price*it.qty)}</span>
    </div>`).join('')}
    <div class="invoice-row total"><span>TỔNG CỘNG</span><span style="color:var(--primary)">${fmt(total)}</span></div>
    <hr class="invoice-divider">
    <button class="btn btn-success" style="width:100%;justify-content:center;margin-top:.5rem" onclick="openPayment('${table}',${total})">💳 Thanh toán</button>
  </div>`;
}

function openPayment(table,total){
  document.getElementById('payment-content').innerHTML=`
    <div class="invoice-row" style="font-size:1rem;margin-bottom:.5rem"><span>Bàn:</span><strong>${table}</strong></div>
    <div class="invoice-row" style="font-size:1.2rem;margin-bottom:1.25rem;border-bottom:2px solid var(--gray-200);padding-bottom:.75rem"><span>Tổng tiền:</span><strong style="color:var(--primary)">${fmt(total)}</strong></div>
    <div class="form-group">
      <label class="form-label">Phương thức thanh toán</label>
      <select class="form-control" id="pay-method">
        <option value="cash">💵 Tiền mặt</option>
        <option value="card">💳 Thẻ ngân hàng</option>
        <option value="qr">📱 QR Code</option>
      </select>
    </div>
    <div class="form-group" id="cash-field">
      <label class="form-label">Khách đưa (nếu tiền mặt)</label>
      <input type="number" class="form-control" id="pay-given" placeholder="${total}" oninput="calcChange(${total})">
    </div>
    <div id="change-display" style="display:none;background:var(--green-light);border-radius:8px;padding:.75rem;text-align:center;font-weight:600;color:var(--green)"></div>
  `;
  openModal('modal-payment');
}

function calcChange(total){
  const given=parseInt(document.getElementById('pay-given')?.value)||0;
  const change=given-total;
  const el=document.getElementById('change-display');
  if(given>0){el.style.display='';el.textContent=change>=0?`Tiền thừa: ${fmt(change)}`:`Thiếu: ${fmt(-change)}`;}
  else el.style.display='none';
}

function processPayment(){
  const table=selectedCashierTable;
  if(!table)return;
  const tableOrders=orders.filter(o=>o.table===table&&!o.paid);
  const total=tableOrders.reduce((s,o)=>s+o.total,0);
  const method=document.getElementById('pay-method')?.value||'cash';
  const methodLabel={'cash':'Tiền mặt','card':'Thẻ','qr':'QR Code'}[method]||method;
  tableOrders.forEach(o=>o.paid=true);
  payments.push({
    id:'HD'+(payments.length+1001),
    table,
    time:nowFull(),
    total,
    method:methodLabel,
    status:'done'
  });
  closeModal('modal-payment');
  showToast('Thanh toán thành công! 🎉','success');
  renderCashier();
}

function renderPaymentHistory(){
  const tbody=document.getElementById('payment-tbody');
  if(!payments.length){
    tbody.innerHTML='<tr><td colspan="6" style="text-align:center;color:var(--gray-400);padding:2rem">Chưa có giao dịch</td></tr>';
    return;
  }
  tbody.innerHTML=[...payments].reverse().map(p=>`<tr>
    <td><strong>${p.id}</strong></td>
    <td>${p.table}</td>
    <td style="font-size:.8rem;color:var(--gray-500)">${p.time}</td>
    <td style="font-weight:700;color:var(--primary)">${fmt(p.total)}</td>
    <td>${p.method}</td>
    <td><span class="badge badge-paid">✅ Đã thanh toán</span></td>
  </tr>`).join('');
}

// ===================== WEBSITE =====================
let webCat='all';
function filterWebCat(cat,el){
  webCat=cat;
  document.querySelectorAll('#web-cat-tabs .cat-tab').forEach(b=>b.classList.remove('active'));
  el.classList.add('active');
  renderWebMenu(cat);
}

function renderWebMenu(cat){
  const items=menuData.filter(m=>cat==='all'||m.cat===cat);
  document.getElementById('web-menu-grid').innerHTML=items.map(m=>`
    <div class="web-menu-card">
      <div class="web-menu-img">${m.emoji}</div>
      <div class="web-menu-body">
        <div class="web-menu-name">${m.name}</div>
        <div class="web-menu-desc">${m.desc}</div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:.6rem">
          <span class="web-menu-price">${fmt(m.price)}</span>
          <span class="badge ${menuStatus[m.id]?'badge-avail':'badge-out'}">${menuStatus[m.id]?'Còn món':'Hết món'}</span>
        </div>
      </div>
    </div>`).join('');
}

// ===================== INIT =====================
initApp();