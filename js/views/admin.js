// Super Admin Panel view
const AdminView = {
  tab:'overview',
  kpis(){
    const os=Store.state.orders;
    const gmv=os.reduce((s,o)=>s+o.total,0);
    const delivered=os.filter(o=>o.status==='delivered');
    const avg=delivered.length? Math.round(delivered.reduce((s,o)=>s+38,0)/delivered.length):0;
    return {gmv,orders:os.length,riders:Store.state.riders.filter(r=>r.online).length,
      restaurants:Store.state.restaurants.filter(r=>r.status==='Open').length,avg,
      openTickets:Store.state.tickets.filter(t=>t.status==='open').length};
  },
  render(){
    const tabs=['overview','restaurants','riders','marketing','support','ledger'];
    return `
    <div class="wrap page">
      <div class="section-t" style="margin-top:0">
        <div><h1>Super Admin</h1><p class="muted small">FreshFleet operations · Pakistan</p></div>
        <div class="row">${tabs.map(t=>`
          <button class="chip" aria-pressed="${this.tab===t}" onclick="AdminView.tab='${t}';App.render()">${t[0].toUpperCase()+t.slice(1)}</button>`).join('')}</div>
      </div>
      ${this['render_'+this.tab]()}
    </div>`;
  },
  render_overview(){
    const k=this.kpis();
    const counts=['placed','accepted','preparing','ready','assigned','picked_up','delivered'].map(s=>Store.state.orders.filter(o=>o.status===s).length);
    const max=Math.max(...counts,1);
    const s=Store.state.surge;
    return `
    <div class="stats" style="margin-bottom:18px">
      <div class="stat"><span class="l"><i data-lucide="trending-up"></i> GMV</span><span class="v hero-num">${Store.fmt(k.gmv)}</span><span class="d up"><i data-lucide="trending-up"></i> 18% this week</span></div>
      <div class="stat"><span class="l"><i data-lucide="package"></i> Orders</span><span class="v">${k.orders}</span><span class="d up"><i data-lucide="trending-up"></i> 6%</span></div>
      <div class="stat"><span class="l"><i data-lucide="bike"></i> Active riders</span><span class="v">${k.riders}</span></div>
      <div class="stat"><span class="l"><i data-lucide="store"></i> Open restaurants</span><span class="v">${k.restaurants}</span></div>
      <div class="stat"><span class="l"><i data-lucide="clock"></i> Avg delivery</span><span class="v">${k.avg||32} min</span></div>
      <div class="stat"><span class="l"><i data-lucide="life-buoy"></i> Open tickets</span><span class="v" style="color:${k.openTickets?'var(--accent-deep)':'var(--success)'}">${k.openTickets}</span></div>
    </div>
    <div class="section-t"><h2>Live operations map</h2><span class="badge ok"><i data-lucide="radio"></i> Redis geo · live</span></div>
    <div class="map-box" style="height:260px" role="img" aria-label="Map of active riders and orders">
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 15 H100 M0 32 H100 M0 48 H100 M20 0 V60 M45 0 V60 M70 0 V60 M90 0 V60" stroke="var(--grid)" stroke-width=".4"/>
        ${Store.state.riders.filter(r=>r.online).map((r,i)=>`<g><circle cx="${12+i*22}" cy="${18+(i%3)*14}" r="3" fill="var(--primary)"/><text x="${12+i*22}" y="${14+(i%3)*14}" fill="var(--muted)" font-size="2.6" text-anchor="middle">${r.name.split(' ')[0]}</text></g>`).join('')}
        ${Store.state.orders.filter(o=>['placed','preparing','ready','picked_up'].includes(o.status)).slice(0,5).map((o,i)=>`<circle cx="${25+i*14}" cy="${44-(i%3)*8}" r="2.4" fill="var(--accent-deep)"/>`).join('')}
      </svg>
    </div>
    <div class="section-t"><h2>Pricing controls</h2><span class="badge ${s.on?'err':'ok'}">${s.on?'<i data-lucide="zap"></i> Surge ACTIVE ×'+s.mult:'No surge'}</span></div>
    <div class="card row" style="margin-bottom:14px">
      <div class="field" style="flex:1;margin:0"><label for="surgecity">Surge city</label>
        <select id="surgecity">${['Karachi','Lahore','Islamabad','All'].map(c=>`<option ${s.city===c?'selected':''}>${c}</option>`).join('')}</select></div>
      <div class="field" style="flex:1;margin:0"><label for="surgemult">Multiplier (1–3)</label>
        <input id="surgemult" type="number" min="1" max="3" step="0.1" value="${s.mult}"></div>
      <div style="align-self:flex-end" class="row">
        <button class="btn btn-ghost btn-sm" onclick="QuickBite.adminSurge()">Save config</button>
        <button class="btn ${s.on?'btn-danger':'btn-primary'} btn-sm" onclick="QuickBite.adminSurgeToggle()">${s.on?'Turn surge off':'Turn surge on'}</button></div>
    </div>
    <div class="card">
      <strong class="small">Delivery fee zones</strong>
      <p class="small muted" style="margin:4px 0 10px">A zone fee overrides every restaurant's own fee in that city. Leave blank to use restaurant defaults.</p>
      ${['Karachi','Lahore','Islamabad'].map(c=>`
        <div class="row" style="margin-bottom:8px">
          <span class="small" style="width:100px">${c}</span>
          <input id="zone_${c}" type="number" min="0" placeholder="default" style="flex:1;max-width:160px"
            value="${Store.state.zones[c]===null?'':Store.state.zones[c]}" aria-label="Delivery fee for ${c}">
          <button class="btn btn-ghost btn-sm" onclick="QuickBite.adminSetZone('${c}')">Apply</button>
          <span class="small muted">${Store.state.zones[c]===null?'using restaurant fees':'overriding at '+Store.fmt(Store.state.zones[c])}</span>
        </div>`).join('')}
    </div>
    <div class="section-t"><h2>Order funnel</h2></div>
    <div class="card">${['placed','accepted','preparing','ready','assigned','picked_up','delivered'].map((st,i)=>`
      <div class="row" style="margin-bottom:8px"><span class="small muted" style="width:110px">${st.replace('_',' ')}</span>
        <div style="flex:1;height:10px;background:var(--surface2);border-radius:99px;overflow:hidden">
          <div style="width:${counts[i]/max*100}%;height:100%;background:var(--primary);border-radius:99px;transition:width .4s"></div></div>
        <strong class="small">${counts[i]}</strong></div>`).join('')}</div>`;
  },
  render_restaurants(){
    return `<div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Restaurant</th><th scope="col">City</th><th scope="col">Rating</th><th scope="col">Commission %</th><th scope="col">Featured</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
      <tbody>${Store.state.restaurants.map(r=>`<tr>
        <td><span class="row" style="flex-wrap:nowrap;gap:8px">${foodPic({img:r.cover,alt:r.name+' — '+r.cuisine+' restaurant cover',w:96,h:68,cls:'rthumb',sizes:'56px'})}<span>${r.name}</span></span></td>
        <td>${r.city}</td><td><span class="rating-ic"><i data-lucide="star"></i> ${r.rating}</span></td>
        <td><input id="com_${r.id}" type="number" min="0" max="40" value="${r.commissionPct}" style="width:70px;min-height:36px;padding:6px 8px" aria-label="Commission % for ${r.name}">
          <button class="btn btn-ghost btn-sm" onclick="QuickBite.adminSetCommission('${r.id}')">Save</button></td>
        <td><button class="btn ${r.featured?'btn-primary':'btn-ghost'} btn-sm" onclick="QuickBite.adminToggleFeatured('${r.id}')" aria-label="Toggle featured for ${r.name}"><i data-lucide="star"></i> ${r.featured?'Featured':'Feature'}</button></td>
        <td><span class="badge ${r.status==='Open'?'ok':'err'}">${r.status}</span></td>
        <td><button class="btn ${r.status==='Open'?'btn-danger':'btn-primary'} btn-sm" onclick="QuickBite.toggleRest('${r.id}')">${r.status==='Open'?'Suspend':'Approve'}</button></td></tr>`).join('')}</tbody>
    </table></div>
    <p class="small muted" style="margin-top:10px">Commission applies to delivered orders: restaurant keeps ${100 - (Store.restaurant('r1').commissionPct)}% by default per row above.</p>`;
  },
  render_riders(){
    return `<div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Rider</th><th scope="col">City</th><th scope="col">Bike</th><th scope="col">Trips</th><th scope="col">Rating</th><th scope="col">Docs</th><th scope="col">Status</th></tr></thead>
      <tbody>${Store.state.riders.map(r=>`<tr><td>${r.name}</td><td>${r.city}</td><td>${r.bike}</td><td>${r.trips}</td><td><span class="rating-ic"><i data-lucide="star"></i> ${r.rating}</span></td>
        <td><span class="badge ok">Verified</span></td>
        <td><span class="badge ${r.online?'ok':''}">${r.online?'Online':'Offline'}</span>
        <button class="btn btn-ghost btn-sm" onclick="QuickBite.toggleRider('${r.id}')">${r.online?'Set offline':'Set online'}</button></td></tr>`).join('')}</tbody>
    </table></div>`;
  },
  render_marketing(){
    const codes=Object.entries(Store.state.promos);
    const featured=Store.state.restaurants.filter(r=>r.featured);
    return `
    <div class="section-t" style="margin-top:0"><h2>Create promo code</h2></div>
    <div class="card row">
      <div class="field" style="flex:1;margin:0"><label for="pcode">Code (3–20 letters/numbers)</label>
        <input id="pcode" placeholder="EID25" style="text-transform:uppercase"></div>
      <div class="field" style="flex:1;margin:0"><label for="ppct">Discount % (1–50)</label>
        <input id="ppct" type="number" min="1" max="50" placeholder="25"></div>
      <div style="align-self:flex-end"><button class="btn btn-primary btn-sm" onclick="QuickBite.adminSavePromo()">Create code</button></div>
    </div>
    <div class="section-t"><h2>Active promo codes</h2><span class="badge info">${codes.length}</span></div>
    <div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Code</th><th scope="col">Discount</th><th scope="col">Live in customer cart</th></tr></thead>
      <tbody>${codes.map(([c,p])=>`<tr><td><strong>${c}</strong></td><td>${p.pct}% (max Rs 300)</td>
        <td><span class="badge ok">Yes</span></td></tr>`).join('')}</tbody>
    </table></div>
    <div class="section-t"><h2>Featured banners (home screen)</h2><span class="badge info">${featured.length} featured</span></div>
    ${featured.length? `<div class="grid-rest">${featured.map(r=>`
      <div class="card"><div class="rest-hero" style="border-radius:var(--r-m);margin-bottom:10px">${foodPic({img:r.cover,alt:r.name+' — featured restaurant cover',w:600,h:340,cls:'hero-img',sizes:'(max-width:600px) 90vw, 320px'})}</div>
        <div class="row"><span class="ic" style="width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--primary-soft);color:var(--primary);flex-shrink:0">${cuisineIcon(r.cuisine)}</span>
        <div class="grow"><strong>${r.name}</strong><div class="small muted rating-ic"><i data-lucide="star"></i> ${r.city} · ${r.rating}</div></div>
        <button class="btn btn-ghost btn-sm" onclick="QuickBite.adminToggleFeatured('${r.id}')">Remove</button></div></div>`).join('')}</div>`
      : '<p class="small muted">No featured restaurants — feature some from the Restaurants tab.</p>'}
    <p class="small muted" style="margin-top:10px">Featured restaurants appear first on the customer home with a star badge.</p>`;
  },
  render_support(){
    const open=Store.state.tickets.filter(t=>t.status==='open');
    const done=Store.state.tickets.filter(t=>t.status!=='open');
    return `
    <div class="section-t" style="margin-top:0"><h2>Open tickets</h2><span class="badge ${open.length?'warn':'ok'}">${open.length} open</span></div>
    ${open.length? `<div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Ticket</th><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Issue</th><th scope="col">Refund</th><th scope="col">Action</th></tr></thead>
      <tbody>${open.map(t=>`<tr><td>${t.id}</td><td>${t.order}</td><td>${t.customer}</td><td>${t.subject}</td>
        <td>${t.amount?Store.fmt(t.amount):'—'}</td>
        <td class="row"><button class="btn btn-primary btn-sm" onclick="QuickBite.adminResolveTicket('${t.id}',true)" ${t.amount?'':'disabled'}>Refund & resolve</button>
          <button class="btn btn-ghost btn-sm" onclick="QuickBite.adminResolveTicket('${t.id}',false)">Resolve</button></td></tr>`).join('')}</tbody>
    </table></div>`
    : '<div class="empty card"><div class="big"><i data-lucide="check-circle-2"></i></div><p>No open tickets — the queue is clear.</p></div>'}
    ${done.length? `<div class="section-t"><h2>Resolved</h2></div>
    <div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Ticket</th><th scope="col">Order</th><th scope="col">Issue</th><th scope="col">Outcome</th></tr></thead>
      <tbody>${done.map(t=>`<tr><td>${t.id}</td><td>${t.order}</td><td>${t.subject}</td>
        <td><span class="badge ${t.refunded?'info':'ok'}">${t.refunded?'Refunded '+Store.fmt(t.amount):'Resolved, no refund'}</span></td></tr>`).join('')}</tbody>
    </table></div>`:''}`;
  },
  render_ledger(){
    return `
    <div class="tbl-wrap"><table>
      <thead><tr><th scope="col">Order</th><th scope="col">Items</th><th scope="col">Customer</th><th scope="col">Payment</th><th scope="col">Amount</th><th scope="col">Status</th></tr></thead>
      <tbody>${Store.state.orders.map(o=>`<tr><td>${o.id}</td>
        <td><span class="row" style="flex-wrap:nowrap;gap:8px">${foodPic({img:(o.items[0]&&o.items[0].image)||'',alt:'Food from order '+o.id,w:96,h:68,cls:'rthumb',sizes:'56px'})}<span class="small">${o.items.map(i=>i.name+' ×'+i.qty).join(', ')}</span></span></td>
        <td>${o.customer}</td><td>${o.payment}</td><td>${Store.fmt(o.total)}</td>
        <td><span class="badge ${o.status==='delivered'?'ok':o.status==='rejected'?'err':'warn'}">${o.status.replace('_',' ')}</span></td></tr>`).join('')}</tbody>
    </table></div>
    <div class="section-t"><h2>Audit log</h2></div>
    <div class="card">${Store.state.audit.length? Store.state.audit.map(a=>`<p class="small muted">${new Date(a.t).toLocaleTimeString()} — <strong style="color:var(--text)">${a.action}</strong> ${a.detail}</p>`).join('') : '<p class="small muted">No actions logged yet in this session.</p>'}</div>`;
  }
};