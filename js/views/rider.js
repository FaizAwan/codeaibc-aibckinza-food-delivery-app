// Rider app view (Bilal Ahmed, rd1)
const RiderView = {
  tab:'duty', activeJob:null, offerTimer:null, offerLeft:0,
  proof:{}, chatOpen:false, chatMsgs:[],
  me(){ return Store.rider('rd1'); },
  offers(){ return Object.entries(Store.state.riderOffers).filter(([id])=>{ const o=Store.order(id); return o&&o.restaurantId==='r1'; }); },
  job(){ return Store.state.orders.find(o=>o.riderId==='rd1'&&['assigned','picked_up'].includes(o.status)); },
  history(){ return Store.state.orders.filter(o=>o.riderId==='rd1'&&o.status==='delivered'); },
  // deterministic distance per order (seed orders have no distanceKm)
  dist(o){ return o.distanceKm || +(2.2+(o.id.charCodeAt(3)%40)/10).toFixed(1); },
  // restaurant cover photo for a visual check of the pickup
  restThumb(o){ const r=Store.restaurant(o.restaurantId); return r?r.cover:''; },
  // simulated turn-by-turn steps derived from the drop-off address
  navSteps(o){
    const r=Store.restaurant(o.restaurantId);
    const dest=o.address.split(',')[0];
    return [
      'Head north on '+(r.city)+' Main Boulevard — 800 m',
      'At the signal, turn right onto Shahrah-e-Faisal — 1.6 km',
      'Continue straight past the petrol pump — 1.2 km',
      'Turn left into '+dest+' — 400 m',
      'Destination on your right: '+o.address
    ];
  },
  // ---- earnings wallet maths ----
  wallet(){
    const me=this.me(), hist=this.history();
    const startOfDay=new Date(); startOfDay.setHours(0,0,0,0);
    const weekAgo=startOfDay.getTime()-6*86400000;
    const tipFor=o=>{ const r=Store.ratingFor(o.id); return r?r.tip:0; };
    const payouts=hist.map(o=>({o,pay:o.riderPayout||180,tip:tipFor(o)}));
    const today=payouts.filter(x=>x.o.createdAt>=startOfDay.getTime());
    const week=payouts.filter(x=>x.o.createdAt>=weekAgo);
    const sum=a=>a.reduce((s,x)=>s+x.pay+x.tip,0);
    const tips=hist.reduce((s,o)=>s+tipFor(o),0);
    const cash=Store.cashInHand('rd1');
    return {today:sum(today),week:sum(week),tripsToday:today.length,tripsWeek:week.length,
      tips,cashOrders:cash,cash:cash.reduce((s,o)=>s+o.total,0),
      balance:me.earnings,payouts};
  },
  render(){
    const me=this.me();
    return `
    <div class="wrap page" style="max-width:640px">
      <div class="section-t" style="margin-top:0"><div><h1>Rider app</h1><p class="muted small">${me.name} · ${me.bike} · ★ ${me.rating}</p></div>
        <div class="row">${['duty','wallet'].map(t=>`
          <button class="chip" aria-pressed="${this.tab===t}" onclick="RiderView.tab='${t}';App.render()">${t==='duty'?'Duty':'Earnings wallet'}</button>`).join('')}</div></div>
      ${this.tab==='duty'?this.renderDuty():this.renderWallet()}
    </div>`;
  },
  renderDuty(){
    const me=this.me(), job=this.job();
    return `
    <button class="big-toggle ${me.online?'on':''}" onclick="QuickBite.toggleOnline()" aria-pressed="${me.online}">
      <i data-lucide="${me.online?'zap':'zap-off'}"></i> ${me.online?'You are ONLINE — receiving offers':'You are OFFLINE — tap to go online'}
    </button>
    ${me.online? this.renderOffers()+ (job?this.renderJob(job):'') : '<div class="empty card" style="margin-top:14px"><div class="big"><i data-lucide="moon"></i></div><p>Go online to receive delivery offers.</p></div>'}
    ${this.chatOpen?this.renderChat():''}
    <h2 class="menu-cat">Completed deliveries</h2>
    ${this.history().length? `<div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Order</th><th scope="col">Pickup</th><th scope="col">Distance</th><th scope="col">Total</th><th scope="col">Payout</th><th scope="col">Proof</th></tr></thead>
      <tbody>${this.history().map(o=>`<tr><td>${o.id}</td>
        <td>${foodPic({img:this.restThumb(o),alt:'Pickup restaurant for '+o.id,w:96,h:68,cls:'rthumb',sizes:'56px'})}</td>
        <td>${this.dist(o)} km</td><td>${Store.fmt(o.total)}</td><td>${Store.fmt(o.riderPayout||180)}</td>
        <td><span class="badge ${o.proofPhoto?'ok':''}"><i data-lucide="camera"></i> ${o.proofPhoto?'+ OTP':'OTP'}</span></td></tr>`).join('')}</tbody></table>`
    :'<p class="muted small">No completed trips yet — accept an offer to start earning.</p>'}`;
  },
  renderOffers(){
    const offs=this.offers(); if(!offs.length) return '';
    return offs.map(([id,off])=>{
      const o=Store.order(id), r=Store.restaurant(o.restaurantId);
      const d=this.dist(o);
      // payout preview: base payout + distance bonus, shown before accepting
      const preview=off.payout+Math.round(d*12);
      return `<div class="offer" style="margin-top:14px" role="alert">
        <div class="row" style="justify-content:space-between"><strong>New delivery request</strong><span class="countdown" id="cd">${this.offerLeft||30}s</span></div>
        <div class="row" style="margin:8px 0;align-items:flex-start">
          ${foodPic({img:r.cover,alt:'Pickup at '+r.name,w:120,h:84,cls:'rthumb',sizes:'64px'})}
          <p class="small muted" style="flex:1;min-width:0">Pickup: ${r.name} (${r.city}) → Drop: ${o.address}</p>
        </div>
        <div class="row"><span class="badge info">Payout ~${Store.fmt(preview)}</span>
          <span class="badge"><i data-lucide="map-pin"></i> ${d} km</span><span class="badge">~${Math.max(8,Math.round(d*4))} min ride</span>
          ${o.payment==='COD'?'<span class="badge warn"><i data-lucide="banknote"></i> Collect cash</span>':''}</div>
        <div class="row" style="margin-top:12px">
          <button class="btn btn-primary" style="flex:1" onclick="QuickBite.acceptOffer('${id}')">Accept</button>
          <button class="btn btn-ghost" style="flex:1" onclick="QuickBite.declineOffer('${id}')">Decline</button></div>
      </div>`;
    }).join('');
  },
  renderJob(o){
    const r=Store.restaurant(o.restaurantId);
    const steps=this.navSteps(o);
    const proof=this.proof[o.id]||{photo:false};
    return `<div class="card" style="margin-top:14px;border-color:var(--primary)">
      <div class="row" style="justify-content:space-between"><strong>Active job · ${o.id}</strong><span class="badge warn">${o.status.replace('_',' ')}</span></div>
      <div class="row" style="margin:8px 0">
        ${foodPic({img:r.cover,alt:'Pickup at '+r.name,w:120,h:84,cls:'rthumb',sizes:'64px'})}
        <p class="small muted" style="flex:1;min-width:0"><i data-lucide="banknote"></i> Cash to collect: ${o.payment==='COD'?Store.fmt(o.total):'— (prepaid)'}</p>
      </div>
      <div class="divider"></div>
      <p class="small"><strong>Pickup:</strong> ${r.name}, ${r.city}</p>
      <p class="small"><strong>Drop:</strong> ${o.address} · ${this.dist(o)} km</p>
      ${o.status==='picked_up'?`
      <h3 class="menu-cat">Turn-by-turn navigation</h3>
      <ol class="navsteps">${steps.map((s,i)=>`<li class="${i===0?'now':''}">${s}</li>`).join('')}</ol>
      <div class="map-box" role="img" aria-label="Route to drop-off" style="height:150px">
        <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 15 H100 M0 32 H100 M0 48 H100 M20 0 V60 M45 0 V60 M70 0 V60 M90 0 V60" stroke="var(--grid)" stroke-width=".4"/>
          <path d="M20 48 L45 32 L70 15" stroke="var(--primary)" stroke-width="1.4" fill="none" stroke-dasharray="3 2"/>
          <circle cx="20" cy="48" r="3.4" fill="var(--accent)"/>
          <circle cx="70" cy="15" r="3.4" fill="var(--success)"/>
          <circle cx="45" cy="32" r="4" fill="var(--primary)"/><circle cx="45" cy="32" r="6" fill="none" stroke="var(--primary)" class="pulse"/>
        </svg>
        <span class="badge info" style="position:absolute;top:10px;left:10px">ETA ${Math.max(4,Math.round(this.dist(o)*4))} min</span>
      </div>
      <h3 class="menu-cat">Contact customer (masked)</h3>
      <div class="row">
        <button class="btn btn-ghost btn-sm" onclick="QuickBite.callCustomer('${o.id}')"><i data-lucide="phone"></i> Call +92 3XX-***-${o.otp.slice(0,2)}</button>
        <button class="btn btn-ghost btn-sm" onclick="RiderView.chatOpen=true;App.render()"><i data-lucide="message-circle"></i> Chat (masked)</button>
      </div>
      <p class="small muted" style="margin-top:6px">Both numbers are masked — real numbers are never shown to either side.</p>`:''}
      <h3 class="menu-cat">Proof of delivery</h3>
      <div class="row">
        <span class="badge ${proof.photo?'ok':''}"><i data-lucide="camera"></i> ${proof.photo?'Photo captured':'Photo pending'}</span>
        <span class="badge"><i data-lucide="key-round"></i> OTP ${o.otp}</span>
      </div>
      <div class="row" style="margin-top:12px">
        ${o.status==='assigned'?`<button class="btn btn-primary btn-block" onclick="QuickBite.advance('${o.id}','picked_up')">Mark picked up</button>`:''}
        ${o.status==='picked_up'?`<div class="field" style="flex:1"><label for="otp">Enter customer OTP to complete</label>
          <div class="row"><input id="otp" inputmode="numeric" maxlength="4" placeholder="4-digit OTP" style="flex:1">
          <button class="btn btn-ghost btn-sm" onclick="QuickBite.captureProof('${o.id}')"><i data-lucide="camera"></i> Photo</button>
          <button class="btn btn-primary btn-sm" onclick="QuickBite.completeDelivery('${o.id}')">Deliver</button></div></div>`:''}
      </div></div>`;
  },
  renderWallet(){
    const w=this.wallet();
    return `
    <div class="stats" style="margin-bottom:18px">
      <div class="stat"><span class="l">Today</span><span class="v">${Store.fmt(w.today)}</span><span class="d up">${w.tripsToday} trips</span></div>
      <div class="stat"><span class="l">This week</span><span class="v">${Store.fmt(w.week)}</span><span class="d up">${w.tripsWeek} trips</span></div>
      <div class="stat"><span class="l">Tips earned</span><span class="v" style="color:var(--accent-deep)">${Store.fmt(w.tips)}</span></div>
      <div class="stat"><span class="l">Wallet balance</span><span class="v" style="color:var(--success)">${Store.fmt(w.balance)}</span></div>
    </div>
    <div class="section-t"><h2>Cash in hand (COD)</h2><span class="badge ${w.cash>0?'warn':'ok'}">${w.cash>0?'To hand over':'Settled'}</span></div>
    <div class="card">
      ${w.cashOrders.length? w.cashOrders.map(o=>`
        <div class="row" style="justify-content:space-between;margin-bottom:8px">
          <span class="small">${o.id} · ${o.customer}</span><strong>${Store.fmt(o.total)}</strong></div>`).join('')
      :'<p class="small muted">No unsettled COD deliveries — nice and clean.</p>'}
      <div class="divider"></div>
      <div class="row" style="justify-content:space-between"><span class="muted">Total cash in hand</span>
        <strong style="font-size:1.15rem;color:var(--accent-deep)">${Store.fmt(w.cash)}</strong></div>
      <button class="btn btn-primary btn-block" style="margin-top:12px" ${w.cash>0?'':'disabled'}
        onclick="QuickBite.settleCash()">Hand over cash & settle</button>
      <p class="small muted" style="margin-top:8px">COD cash is deposited at the FreshFleet hub or via partner bank; digital orders settle automatically.</p>
    </div>
    <div class="section-t"><h2>Settlement log</h2></div>
    <div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Settlement</th><th scope="col">Date</th><th scope="col">Orders</th><th scope="col">Amount</th></tr></thead>
      <tbody>${Store.state.settlements.filter(s=>s.riderId==='rd1').map(s=>`
        <tr><td>${s.id}</td><td>${new Date(s.at).toLocaleString()}</td><td>${s.orders.join(', ')}</td><td>${Store.fmt(s.amount)}</td></tr>`).join('')
        ||'<tr><td colspan="4" class="muted">No settlements yet</td></tr>'}</tbody>
    </table></div>
    <div class="section-t"><h2>Trip-level earnings</h2></div>
    <div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Order</th><th scope="col">Distance</th><th scope="col">Payout</th><th scope="col">Tip</th><th scope="col">Total</th></tr></thead>
      <tbody>${w.payouts.map(x=>`<tr><td>${x.o.id}</td><td>${this.dist(x.o)} km</td><td>${Store.fmt(x.pay)}</td>
        <td>${x.tip?Store.fmt(x.tip):'—'}</td><td><strong>${Store.fmt(x.pay+x.tip)}</strong></td></tr>`).join('')
        ||'<tr><td colspan="5" class="muted">No trips yet</td></tr>'}</tbody>
    </table></div>`;
  },
  renderChat(){
    const job=this.job(); const name=job?job.customer:'Customer';
    return `
    <div class="drawer" role="dialog" aria-modal="true" aria-label="Masked customer chat">
      <button class="scrim" onclick="RiderView.chatOpen=false;App.render()" aria-label="Close chat"></button>
      <div class="panel">
        <div class="row"><h2 style="flex:1">Chat — ${name}</h2><button class="icon-btn" onclick="RiderView.chatOpen=false;App.render()" aria-label="Close"><i data-lucide="x"></i></button></div>
        <p class="small muted"><i data-lucide="lock"></i> Masked chat · numbers hidden · logged for safety</p><div class="divider"></div>
        <div style="display:grid;gap:10px;min-height:160px;align-content:start">
          ${this.chatMsgs.map(m=>`<div class="small" style="max-width:85%;padding:10px 14px;border-radius:14px;${m.me
            ?'background:var(--primary);color:#fff;justify-self:end;border-bottom-right-radius:4px'
            :'background:var(--surface2);border:1px solid var(--border);justify-self:start;border-bottom-left-radius:4px'}">${m.t}</div>`).join('')
            ||'<p class="muted small">Say salaam — let the customer know you are on the way.</p>'}
        </div>
        <div class="row" style="margin-top:14px"><input id="rchatin" placeholder="Type a message…" style="flex:1"
          onkeydown="if(event.key==='Enter')QuickBite.riderChatSend()">
          <button class="btn btn-primary btn-sm" onclick="QuickBite.riderChatSend()">Send</button></div>
      </div></div>`;
  }
};