// Nestly app — static demo. State persists in localStorage; see README for real backend.
const KEY = "nestly_v1";
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || seedState(); } catch(e){ S = seedState(); }
let view = "home", currentId = null, galleryIdx = 0, activeThread = null, wizardStep = 0, wizard = {};
let filters = {q:"",purpose:"all",type:"all",minPrice:"",maxPrice:"",beds:"0",sort:"newest",mode:"grid"};

const $ = s => document.querySelector(s);
const app = $("#app");
const money = n => "$" + Number(n).toLocaleString("en-US");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const prop = id => S.properties.find(p=>p.id===id);
const seller = id => SELLERS.find(s=>s.id===id) || SELLERS[0];
const uid = p => p + Date.now().toString(36) + Math.floor(Math.random()*999);
function save(){ localStorage.setItem(KEY, JSON.stringify(S)); badges(); }
function toast(msg){ const t=$("#toast"); t.textContent=msg; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),3200); }
function notify(text){ S.notifications.unshift({id:uid("n"),text,read:false,at:"Just now"}); }
function badges(){
  $("#favBadge").textContent = S.favourites.length || "";
  $("#cmpBadge").textContent = S.compare.length || "";
  $("#msgBadge").textContent = S.conversations.reduce((a,c)=>a+(c.unread||0),0) || "";
  $("#bellBadge").textContent = S.notifications.filter(n=>!n.read).length || "";
  $("#roleSelect").value = S.role;
}
function priceLabel(p){ return money(p.price) + (p.purpose==="rent" ? " / month" : ""); }
function statusPill(p){
  let h = `<span class="pill ${p.purpose==="rent"?"rent":""}">${p.purpose==="rent"?"For rent":"For sale"}</span> `;
  if(p.featured) h += `<span class="pill featured">★ Featured</span> `;
  if(p.status==="sold") h += `<span class="pill sold">${p.purpose==="rent"?"Rented":"Sold"}</span> `;
  if(p.status==="pending") h += `<span class="pill pending">Pending approval</span> `;
  if(p.status==="paused") h += `<span class="pill pending">Paused</span> `;
  return h;
}
function card(p){
  const fav = S.favourites.includes(p.id), cmp = S.compare.includes(p.id);
  return `<article class="card">
    <img class="cover" src="${p.photos[0]}" alt="${esc(p.title)}" loading="lazy">
    <div class="card-body">${statusPill(p)}
      <div class="price">${priceLabel(p)}</div>
      <strong>${esc(p.title)}</strong>
      <div class="muted">${esc(p.area)}, ${esc(p.city)} · ${p.beds} bed · ${p.baths} bath · ${p.sqft.toLocaleString()} sq ft</div>
      <div class="muted">${money(Math.round(p.price/Math.max(p.sqft,1)))} / sq ft · ${p.views} views</div>
      <div class="card-actions">
        <button class="btn btn-primary" data-open="${p.id}">View home</button>
        <button class="btn btn-ghost" data-fav="${p.id}">${fav?"♥ Saved":"♡ Save"}</button>
        <button class="btn btn-ghost" data-cmp="${p.id}">${cmp?"✓ Comparing":"Compare"}</button>
      </div>
    </div></article>`;
}
function liveProps(){ return S.properties.filter(p=>p.status==="active"||p.status==="sold"); }
function applyFilters(list){
  let out = list.filter(p=>{
    if(filters.purpose!=="all" && p.purpose!==filters.purpose) return false;
    if(filters.type!=="all" && p.type!==filters.type) return false;
    if(filters.minPrice && p.price < +filters.minPrice) return false;
    if(filters.maxPrice && p.price > +filters.maxPrice) return false;
    if(+filters.beds && p.beds < +filters.beds) return false;
    if(filters.q){ const q=filters.q.toLowerCase();
      if(!(p.title+" "+p.area+" "+p.city+" "+p.type).toLowerCase().includes(q)) return false; }
    return true;
  });
  if(filters.sort==="low") out.sort((a,b)=>a.price-b.price);
  else if(filters.sort==="high") out.sort((a,b)=>b.price-a.price);
  else if(filters.sort==="beds") out.sort((a,b)=>b.beds-a.beds);
  else out.sort((a,b)=>(b.featured-a.featured)||(a.listedDaysAgo-b.listedDaysAgo));
  return out;
}

// ---------- Views ----------
function vHome(){
  const live = liveProps();
  const featured = live.filter(p=>p.featured);
  const fresh = applyFilters(live).slice(0,6);
  const saleCount = live.filter(p=>p.purpose==="sale"&&p.status==="active").length;
  const rentCount = live.filter(p=>p.purpose==="rent"&&p.status==="active").length;
  const areaCounts = {};
  live.forEach(p=>{ areaCounts[p.area]=(areaCounts[p.area]||0)+1; });
  const areas = Object.entries(areaCounts).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const heroMain = featured[0] || live[0];
  const heroSide = [live[3], live[11], live[4]].filter(Boolean);
  const enquiries = (S.conversations||[]).length;
  const viewings = (S.viewings||[]).length;
  const offers = (S.offers||[]).length;
  app.innerHTML = `
  <section class="lp-hero">
    <div class="lp-hero-copy reveal">
      <div class="lp-eyebrow"><span class="lp-dot"></span> Austin · Sale &amp; rent · USD</div>
      <h1>Sellers list.<br>Buyers <span class="lp-accent">find home.</span></h1>
      <p class="lp-sub">Nestly connects property sellers and buyers in one clean place — search real listings, compare homes, message the seller, book a viewing and make an offer. No spreadsheet, no scattered posts.</p>
      <form class="lp-search" id="heroSearch">
        <div class="lp-seg" role="tablist" aria-label="Buy or rent">
          <button type="button" class="on" data-seg="sale">Buy</button>
          <button type="button" data-seg="rent">Rent</button>
          <button type="button" data-seg="all">Both</button>
        </div>
        <div class="lp-search-row">
          <input name="q" placeholder="Search area or keyword — try Zilker" aria-label="Search area or keyword">
          <select name="maxPrice" aria-label="Maximum price">
            <option value="">Any price</option>
            <option value="500000">Sale up to $500k</option>
            <option value="900000">Sale up to $900k</option>
            <option value="2000">Rent up to $2,000/mo</option>
            <option value="3000">Rent up to $3,000/mo</option>
          </select>
          <button class="btn btn-terra lp-search-btn" type="submit">Search homes</button>
        </div>
      </form>
      <div class="lp-trust">
        <span>✓ ${saleCount} homes for sale</span><span>✓ ${rentCount} homes for rent</span><span>✓ Viewings &amp; offers built in</span>
      </div>
      <p class="lp-demo-note">Live demo with fictional Austin listings — everything you do is saved in this browser.</p>
    </div>
    <div class="lp-hero-media reveal">
      <button class="lp-hero-main" data-open="${heroMain.id}" aria-label="View ${esc(heroMain.title)}">
        <img src="${heroMain.photos[0]}" alt="${esc(heroMain.title)}">
        <span class="lp-photo-tag">★ Featured</span>
        <span class="lp-photo-info"><strong>${priceLabel(heroMain)}</strong><small>${esc(heroMain.title)} · ${esc(heroMain.area)}</small>
        <small>${heroMain.beds} bed · ${heroMain.baths} bath · ${heroMain.sqft.toLocaleString()} sq ft</small></span>
      </button>
      <div class="lp-hero-side">
        ${heroSide.map(p=>`<button class="lp-hero-thumb" data-open="${p.id}" aria-label="View ${esc(p.title)}">
          <img src="${p.photos[0]}" alt="${esc(p.title)}" loading="lazy">
          <span><strong>${priceLabel(p)}</strong><small>${esc(p.area)} · ${p.beds} bed</small></span></button>`).join("")}
      </div>
      <div class="lp-float lp-float-a"><strong>Viewing approved</strong><small>Sat 11:00 · Zilker craftsman</small></div>
      <div class="lp-float lp-float-b"><strong>New offer received</strong><small>Seller notified instantly</small></div>
    </div>
  </section>

  <section class="lp-stats reveal" aria-label="Nestly demo numbers">
    <div><strong>${live.length}</strong><span>live demo listings</span></div>
    <div><strong>${areas.length}+</strong><span>Austin areas covered</span></div>
    <div><strong>${enquiries}</strong><span>buyer conversations</span></div>
    <div><strong>${viewings + offers}</strong><span>viewings &amp; offers tracked</span></div>
    <p class="lp-stats-note">Illustrative demo figures from the seeded fictional listings — your real numbers depend on your market.</p>
  </section>

  <section class="lp-section reveal" id="featured">
    <div class="lp-section-head"><div><div class="lp-kicker">Featured homes</div><h2>Homes sellers are promoting</h2>
    <p class="muted">Real seeded listings — tap any home to see photos, details and the seller.</p></div>
    <button class="btn btn-primary" data-nav="search">See all homes →</button></div>
    <div class="grid">${featured.map(card).join("")}</div>
  </section>

  <section class="lp-section reveal" id="how">
    <div class="lp-kicker">How it works</div><h2>From listed to offer, in three steps</h2>
    <div class="lp-steps">
      <article><span class="lp-step-num">1</span><h3>Search &amp; shortlist</h3>
        <p>Buyers filter by area, price, beds and type, save favourites and compare up to three homes side by side.</p>
        <div class="lp-mini">Zilker · 4 bed · under $900k</div></article>
      <article><span class="lp-step-num">2</span><h3>Message &amp; view</h3>
        <p>Message the seller directly, book a viewing slot, and get approved or rescheduled without phone tag.</p>
        <div class="lp-mini">✓ Viewing approved · Sat 11:00</div></article>
      <article><span class="lp-step-num">3</span><h3>Make an offer</h3>
        <p>Submit an offer with conditions. Sellers accept, decline or counter — both sides see the status instantly.</p>
        <div class="lp-mini">Offer sent · seller notified</div></article>
    </div>
    <div class="lp-steps lp-steps-seller">
      <article><h3>Sellers publish in minutes</h3><p>A simple wizard — type, location, price, photos, amenities, preview, publish. Listings go through admin approval, then live in search.</p></article>
      <article><h3>Every enquiry in one inbox</h3><p>Messages, viewing requests and offers land in the seller dashboard with notifications, so nothing gets lost in texts and emails.</p></article>
      <article><h3>Know what is working</h3><p>Views, favourites, enquiries and offers per listing, with Featured boosts when you want more eyes on a home.</p></article>
    </div>
  </section>

  <section class="lp-seller reveal" id="seller">
    <div class="lp-seller-copy">
      <div class="lp-kicker lp-kicker-light">For sellers &amp; agents</div>
      <h2>Your listings, enquiries and offers — one calm dashboard.</h2>
      <p>Publish a home, approve viewings, reply to buyers and track performance without juggling portals, posts and spreadsheets.</p>
      <ul class="lp-checks">
        <li>✓ Listing wizard with photo picker and preview</li>
        <li>✓ Enquiry inbox, viewing approvals, offer decisions</li>
        <li>✓ Views, favourites and conversion per listing</li>
        <li>✓ Featured boosts and seller plans</li>
      </ul>
      <div class="lp-cta-row"><button class="btn btn-terra" data-nav="sell">List your property</button>
      <button class="btn btn-outline-light" data-nav="dashboard">Open seller dashboard</button></div>
    </div>
    <div class="lp-dash" aria-hidden="true">
      <div class="lp-dash-bar"><span></span><span></span><span></span><small>nestly.app/dashboard</small></div>
      <div class="lp-dash-body">
        <div class="lp-dash-kpis">
          <div><small>Live listings</small><strong>${saleCount + rentCount}</strong></div>
          <div><small>Enquiries</small><strong>${enquiries}</strong></div>
          <div><small>Viewings</small><strong>${viewings}</strong></div>
          <div><small>Offers</small><strong>${offers}</strong></div>
        </div>
        <div class="lp-dash-alert">2 viewing requests waiting · 1 offer needs your reply</div>
        <div class="lp-dash-chart"><small>Enquiries, last 6 months</small>
          <div class="lp-bars">${[35,55,48,70,84,92].map(v=>`<i style="height:${v}%"></i>`).join("")}</div></div>
      </div>
    </div>
  </section>

  <section class="lp-section reveal" id="features">
    <div class="lp-kicker">Features</div><h2>Everything a property marketplace needs</h2>
    <div class="lp-bento">
      <article class="lp-bento-wide"><h3>Search that actually filters</h3><p>Keyword, buy/rent, type, price, beds, baths, area and amenities — results update instantly, with a map view and sorting.</p><div class="lp-mini">20 homes · Zilker · 4 bed · under $900k</div></article>
      <article><h3>Favourites &amp; compare</h3><p>Save homes, then compare up to three on price, size, price per sq ft and amenities.</p></article>
      <article><h3>Messaging built in</h3><p>Buyer–seller threads per home, with unread badges and notifications.</p></article>
      <article><h3>Viewings &amp; offers</h3><p>Book a slot, get approved, submit an offer, accept or counter — tracked both sides.</p></article>
      <article><h3>Seller analytics</h3><p>Views, favourites, enquiries and offers per listing, plus a conversion funnel.</p></article>
      <article class="lp-bento-wide"><h3>Admin moderation &amp; trust</h3><p>Listings are approved before they go live, sellers can be verified, and reports are handled in the admin dashboard.</p><div class="lp-mini">Pending listing → approved → live in search</div></article>
    </div>
  </section>

  <section class="lp-section reveal" id="areas">
    <div class="lp-kicker">Popular areas</div><h2>Start with a neighbourhood</h2>
    <p class="muted">Tap an area to see its homes instantly.</p>
    <div class="lp-areas">${areas.map(([a,c])=>`<button data-area="${esc(a)}"><strong>${esc(a)}</strong><small>${c} home${c===1?"":"s"}</small></button>`).join("")}</div>
  </section>

  <section class="lp-section reveal">
    <div class="lp-section-head"><div><div class="lp-kicker">Fresh on Nestly</div><h2>Just listed</h2></div>
    <button class="btn btn-ghost" data-nav="search">Browse all →</button></div>
    <div class="grid">${fresh.map(card).join("")}</div>
  </section>

  <section class="lp-section reveal" id="pricing">
    <div class="lp-kicker">Pricing</div><h2>Simple plans for sellers</h2>
    <p class="muted">Buyers search free. Sellers pick a plan — demo checkout is simulated, no payment is taken.</p>
    <div class="lp-pricing">
      <article><h3>Free</h3><div class="lp-price">$0<span>/month</span></div>
        <ul><li>1 active listing</li><li>Enquiries &amp; viewings</li><li>Basic stats</li></ul>
        <button class="btn btn-ghost" data-nav="plans">Start free</button></article>
      <article class="lp-plan-hot"><span class="lp-plan-tag">Most popular</span><h3>Seller Pro</h3><div class="lp-price">$49<span>/month</span></div>
        <ul><li>10 active listings</li><li>Featured credits included</li><li>Full analytics &amp; funnel</li><li>Verified badge</li></ul>
        <button class="btn btn-terra" data-nav="plans">Start with Pro</button></article>
      <article><h3>Agency</h3><div class="lp-price">$149<span>/month</span></div>
        <ul><li>Unlimited listings</li><li>Team seats &amp; roles</li><li>Priority placement</li></ul>
        <button class="btn btn-ghost" data-nav="plans">Start with Agency</button></article>
    </div>
  </section>

  <section class="lp-section reveal" id="faq">
    <div class="lp-kicker">FAQ</div><h2>Questions, answered plainly</h2>
    <div class="lp-faq">
      <details><summary>Is Nestly for buying, renting, or both?</summary><p>Both. Every listing is marked for sale or for rent, prices are in USD, and rent listings show deposit, lease term and available date.</p></details>
      <details><summary>How do I list my property?</summary><p>Tap Sell, complete the short wizard — type, location, price, photos, amenities — preview and publish. An admin approves it, then it appears in search.</p></details>
      <details><summary>How do viewings and offers work?</summary><p>Buyers pick a viewing slot and the seller approves or declines. Offers include amount and conditions; sellers accept, decline or counter, and both sides see the status.</p></details>
      <details><summary>Is this real data?</summary><p>No — this is a demo with fictional Austin listings, saved in your browser. Payments are simulated and labelled. The production path is in the README.</p></details>
      <details><summary>What does it cost buyers?</summary><p>Nothing. Searching, favourites, compare, messaging, viewings and offers are free for buyers. Sellers choose a plan.</p></details>
    </div>
  </section>

  <section class="lp-final reveal">
    <img src="assets/nestly-logo.png" alt="Nestly logo">
    <h2>Your next home is already listed.</h2>
    <p>Search the demo, book a viewing, or list a property — sellers list, buyers find home.</p>
    <div class="lp-cta-row lp-cta-center">
      <button class="btn btn-terra" data-nav="search">Try live demo</button>
      <button class="btn btn-outline-light" data-nav="sell">List a property</button>
    </div>
  </section>`;
  let segPurpose = "sale";
  app.querySelectorAll("[data-seg]").forEach(b=>b.onclick=()=>{
    segPurpose=b.dataset.seg;
    app.querySelectorAll("[data-seg]").forEach(x=>x.classList.toggle("on",x===b));
  });
  $("#heroSearch").onsubmit = e=>{ e.preventDefault(); const f=new FormData(e.target);
    filters.q=f.get("q"); filters.purpose=segPurpose; filters.maxPrice=f.get("maxPrice"); go("search"); };
  const io = ("IntersectionObserver" in window) ? new IntersectionObserver(es=>es.forEach(en=>{
    if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); } }),{threshold:.08}) : null;
  app.querySelectorAll(".reveal").forEach(el=> io ? io.observe(el) : el.classList.add("in"));
}
function vSearch(){
  const results = applyFilters(liveProps());
  app.innerHTML = `<h1>Buy &amp; rent in Austin</h1><p class="muted">${results.length} homes match. Filters update instantly.</p>
  <form class="filters" id="filterForm">
    <div><label>Keyword / area</label><input name="q" value="${esc(filters.q)}" placeholder="Zilker, pool, loft…"></div>
    <div><label>Purpose</label><select name="purpose">${["all","sale","rent"].map(v=>`<option ${filters.purpose===v?"selected":""} value="${v}">${v==="all"?"Buy & rent":v}</option>`).join("")}</select></div>
    <div><label>Type</label><select name="type">${["all","house","apartment","plot","commercial"].map(v=>`<option ${filters.type===v?"selected":""} value="${v}">${v}</option>`).join("")}</select></div>
    <div><label>Min price $</label><input name="minPrice" type="number" value="${filters.minPrice}"></div>
    <div><label>Max price $</label><input name="maxPrice" type="number" value="${filters.maxPrice}"></div>
    <div><label>Min beds</label><select name="beds">${[0,1,2,3,4,5].map(v=>`<option ${+filters.beds===v?"selected":""} value="${v}">${v||"Any"}</option>`).join("")}</select></div>
    <div><label>Sort</label><select name="sort">
      ${[["newest","Newest / featured"],["low","Price low → high"],["high","Price high → low"],["beds","Most beds"]].map(([v,l])=>`<option ${filters.sort===v?"selected":""} value="${v}">${l}</option>`).join("")}
    </select></div>
    <button class="btn btn-primary" type="submit">Apply filters</button>
    <button class="btn btn-ghost" type="button" id="saveSearch">Save search</button>
  </form>
  <div class="toolbar">
    <button class="btn ${filters.mode==="grid"?"btn-primary":"btn-ghost"}" data-mode="grid">Grid</button>
    <button class="btn ${filters.mode==="map"?"btn-primary":"btn-ghost"}" data-mode="map">Map</button>
    <button class="btn btn-ghost" id="clearFilters">Clear all</button>
  </div>
  ${results.length===0 ? `<div class="empty"><h3>No homes match</h3><p class="muted">Try widening the price or clearing filters.</p><button class="btn btn-primary" id="clearFilters2">Clear filters</button></div>`
   : filters.mode==="map"
     ? `<div class="mapbox">${results.map(p=>`<button class="pin" style="left:${p.x}%;top:${p.y}%" data-open="${p.id}">${p.purpose==="rent"?money(p.price)+"/mo":money(Math.round(p.price/1000))+"k"}</button>`).join("")}</div>
        <p class="muted">Stylised demo map. For a real map, add Mapbox/Google Maps with your own API key (see README).</p>
        <div class="grid">${results.map(card).join("")}</div>`
     : `<div class="grid">${results.map(card).join("")}</div>`}`;
  $("#filterForm").onsubmit = e=>{ e.preventDefault(); Object.assign(filters,Object.fromEntries(new FormData(e.target))); render(); };
  const clear=()=>{ filters={q:"",purpose:"all",type:"all",minPrice:"",maxPrice:"",beds:"0",sort:"newest",mode:filters.mode}; render(); };
  $("#clearFilters").onclick=clear; const c2=$("#clearFilters2"); if(c2)c2.onclick=clear;
  $("#saveSearch").onclick=()=>{ S.savedSearches.unshift({id:uid("ss"),label:(filters.q||"Austin")+" · "+filters.purpose+(filters.maxPrice?" · under "+money(filters.maxPrice):""),q:filters.q,purpose:filters.purpose,maxPrice:filters.maxPrice});
    save(); toast("Search saved. New matches will appear in notifications."); };
  app.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{filters.mode=b.dataset.mode;render();});
}

function vDetail(){
  const p = prop(currentId); if(!p){ go("search"); return; }
  if(!S.recentlyViewed.includes(p.id)){ S.recentlyViewed.unshift(p.id); S.recentlyViewed=S.recentlyViewed.slice(0,8); }
  p.views++; save();
  const s = seller(p.sellerId);
  const similar = liveProps().filter(x=>x.id!==p.id && (x.area===p.area||x.purpose===p.purpose)).slice(0,3);
  const monthly = p.purpose==="sale" ? Math.round((p.price*0.8)*(0.065/12)/(1-Math.pow(1+0.065/12,-360))) : null;
  app.innerHTML = `<button class="btn btn-ghost" data-nav="search">← Back to search</button>
  <div class="detail" style="margin-top:16px"><div>
    <div class="gallery"><img class="main" src="${p.photos[galleryIdx]}" alt="${esc(p.title)}">
      <div class="thumbs">${p.photos.map((ph,i)=>`<img src="${ph}" data-thumb="${i}" class="${i===galleryIdx?"sel":""}" alt="Photo ${i+1}">`).join("")}</div></div>
    <div class="panel" style="margin-top:18px">${statusPill(p)}<h1>${esc(p.title)}</h1>
      <div class="price">${priceLabel(p)}</div>
      <p class="muted">${esc(p.area)}, ${esc(p.city)} · ${p.beds} bed · ${p.baths} bath · ${p.sqft.toLocaleString()} sq ft · Built ${p.yearBuilt} · ${money(Math.round(p.price/Math.max(p.sqft,1)))}/sq ft</p>
      ${p.purpose==="rent"?`<p>Deposit ${money(p.deposit)} · Lease ${esc(p.leaseTerm)} · Available ${esc(p.availableFrom)} · Bills ${p.billsIncluded?"included":"not included"} · ${esc(p.furnishing)}</p>`:""}
      <p>${esc(p.description)}</p>
      <h3>Amenities</h3><div class="amen">${p.amenities.map(a=>`<span>${esc(a)}</span>`).join("")}</div>
      <h3>Price history</h3>${p.priceHistory.map(h=>`<p>${esc(h.label)}: <strong>${money(h.price)}${p.purpose==="rent"?"/mo":""}</strong></p>`).join("")}
      <h3>Area</h3><p class="muted">${esc(p.area)} — walkable streets, local cafés, parks and bus routes nearby. Schools and transport summary is demo content; connect a places API for live data.</p>
      <div class="card-actions">
        <button class="btn btn-ghost" data-fav="${p.id}">${S.favourites.includes(p.id)?"♥ Saved":"♡ Save"}</button>
        <button class="btn btn-ghost" data-cmp="${p.id}">Compare</button>
        <button class="btn btn-ghost" id="shareBtn">Copy share link</button>
        <button class="btn btn-ghost" id="reportBtn">Report listing</button>
        <button class="btn btn-ghost" id="docBtn">Request documents</button>
      </div></div>
    ${p.purpose==="sale" ? `<div class="panel"><h3>Mortgage calculator</h3>
      <label>Deposit %</label><input id="depPct" type="number" value="20" min="0" max="90">
      <label>Interest rate %</label><input id="rate" type="number" step="0.1" value="6.5">
      <label>Term (years)</label><input id="term" type="number" value="30">
      <p>Estimated monthly payment: <strong id="mortOut">${money(monthly)}</strong></p></div>`
    : `<div class="panel"><h3>Rent affordability</h3><label>Your monthly income $</label><input id="income" type="number" value="7500">
      <p id="affordOut"></p></div>`}
  </div>
  <aside>
    <div class="panel"><h3>Seller</h3><p><strong>${esc(s.name)}</strong> ${s.verified?"· ✓ Verified":""}<br>${esc(s.agency)}<br><span class="muted">${esc(s.areas)}</span><br>★ ${s.rating} (${s.reviews} reviews)</p>
      <button class="btn btn-ghost" id="sellerBtn">View seller profile</button>
      <button class="btn btn-ghost" id="phoneBtn">Reveal phone</button><p id="phoneOut"></p></div>
    <div class="panel"><h3>Message the seller</h3>
      <textarea id="enquiryText" rows="3" placeholder="Hi, is this home still available?">Hi ${esc(s.name.split(" ")[0])}, is this home still available?</textarea>
      <p><button class="btn btn-primary" id="enquiryBtn">Send enquiry</button></p></div>
    <div class="panel"><h3>Book a viewing</h3>
      <label>Date</label><input id="viewDate" type="date" value="2026-12-19">
      <label>Time</label><select id="viewTime"><option>10:30</option><option>12:00</option><option>14:00</option><option>16:30</option></select>
      <p><button class="btn btn-terra" id="viewBtn">Request viewing</button></p></div>
    ${p.purpose==="sale" ? `<div class="panel"><h3>Make an offer</h3>
      <label>Offer amount $</label><input id="offerAmt" type="number" value="${Math.round(p.price*0.96)}">
      <label>Conditions</label><input id="offerCond" value="Subject to inspection">
      <label>Expiry</label><input id="offerExp" type="date" value="2026-12-23">
      <p><button class="btn btn-primary" id="offerBtn">Submit offer</button></p></div>` : ""}
  </aside></div>
  <section class="section"><h2>Similar homes</h2><div class="grid">${similar.map(card).join("")}</div></section>`;
  app.querySelectorAll("[data-thumb]").forEach(t=>t.onclick=()=>{galleryIdx=+t.dataset.thumb;render();});
  $("#shareBtn").onclick=()=>{ navigator.clipboard && navigator.clipboard.writeText(location.href.split("#")[0]+"#"+p.id); toast("Share link copied."); };
  $("#reportBtn").onclick=()=>{ S.reports.unshift({id:uid("r"),propertyId:p.id,reason:"Reported by buyer",status:"open"}); notify("Report sent to admin for "+p.title); save(); toast("Thanks — admin will review this listing."); };
  $("#docBtn").onclick=()=>{ sendMessage(p,"Could you share the floor plan / brochure for this home?"); toast("Document request sent to the seller."); };
  $("#phoneBtn").onclick=()=>{ $("#phoneOut").textContent=s.phone; };
  $("#sellerBtn").onclick=()=>vSeller(s.id);
  $("#enquiryBtn").onclick=()=>{ sendMessage(p,$("#enquiryText").value); toast("Enquiry sent. Find the thread in Messages."); go("messages"); };
  $("#viewBtn").onclick=()=>{ S.viewings.unshift({id:uid("v"),propertyId:p.id,buyer:"Alex Rivera (you)",date:$("#viewDate").value,time:$("#viewTime").value,status:"pending"});
    notify("Viewing requested for "+p.title); save(); toast("Viewing requested — seller will approve or decline."); };
  const ob=$("#offerBtn"); if(ob) ob.onclick=()=>{ const amt=+$("#offerAmt").value; if(!amt) return toast("Enter an offer amount.");
    S.offers.unshift({id:uid("o"),propertyId:p.id,buyer:"Alex Rivera (you)",amount:amt,status:"pending",conditions:$("#offerCond").value,expiry:$("#offerExp").value});
    notify("Offer of "+money(amt)+" sent for "+p.title); save(); toast("Offer sent to the seller."); };
  const calc=()=>{ const d=+$("#depPct").value/100, r=+$("#rate").value/100/12, n=+$("#term").value*12, loan=p.price*(1-d);
    $("#mortOut").textContent = money(Math.round(loan*r/(1-Math.pow(1+r,-n)))); };
  ["depPct","rate","term"].forEach(id=>{ const el=document.getElementById(id); if(el) el.oninput=calc; });
  const inc=$("#income"); if(inc){ const f=()=>{ const ratio=p.price/Math.max(+inc.value,1);
    $("#affordOut").textContent = "Rent is "+Math.round(ratio*100)+"% of income — "+(ratio<=0.3?"within the usual 30% guideline.":"above the usual 30% guideline."); };
    inc.oninput=f; f(); }
}
function sendMessage(p,text){
  let c = S.conversations.find(x=>x.propertyId===p.id);
  if(!c){ c={id:uid("c"),propertyId:p.id,buyer:"Alex Rivera (you)",sellerId:p.sellerId,unread:0,messages:[]}; S.conversations.unshift(c); }
  c.messages.push({from:"buyer",text,at:"Just now"});
  c.messages.push({from:"seller",text:"Thanks for your enquiry — I'll confirm shortly. (Demo auto-reply)",at:"Just now"});
  c.unread=(c.unread||0)+1; save();
}
function vSeller(id){
  const s=seller(id), listings=S.properties.filter(p=>p.sellerId===id&&p.status!=="pending");
  const revs=S.reviews.filter(r=>r.sellerId===id);
  app.innerHTML=`<button class="btn btn-ghost" data-nav="search">← Back</button>
  <div class="panel" style="margin-top:16px"><h1>${esc(s.name)} ${s.verified?"✓":""}</h1>
  <p>${esc(s.agency)} · ${esc(s.phone)}<br><span class="muted">Areas: ${esc(s.areas)}</span><br>★ ${s.rating} from ${s.reviews} reviews</p></div>
  <h2>Listings by ${esc(s.name.split(" ")[0])}</h2><div class="grid">${listings.map(card).join("")||'<div class="empty">No live listings.</div>'}</div>
  <section class="section panel"><h2>Reviews</h2>${revs.map(r=>`<p>${"★".repeat(r.stars)} <strong>${esc(r.by)}</strong> — ${esc(r.text)}</p>`).join("")||'<p class="muted">No reviews yet.</p>'}
  <label>Leave a review</label><select id="revStars"><option>5</option><option>4</option><option>3</option></select>
  <textarea id="revText" rows="2" placeholder="How was working with this seller?"></textarea>
  <p><button class="btn btn-primary" id="revBtn">Post review</button></p></section>`;
  $("#revBtn").onclick=()=>{ if(!$("#revText").value.trim()) return toast("Write a short review first.");
    S.reviews.unshift({sellerId:id,by:"Alex Rivera (you)",stars:+$("#revStars").value,text:$("#revText").value}); save(); toast("Review posted."); vSeller(id); };
}
function vFavourites(){
  const list=S.favourites.map(prop).filter(Boolean);
  app.innerHTML=`<h1>Favourites</h1><p class="muted">Saved homes, with price-drop alerts in notifications.</p>
  ${list.length?`<div class="grid">${list.map(card).join("")}</div>`:`<div class="empty"><h3>No favourites yet</h3><button class="btn btn-primary" data-nav="search">Browse homes</button></div>`}
  <section class="section"><h2>Recently viewed</h2><div class="grid">${S.recentlyViewed.map(prop).filter(Boolean).map(card).join("")}</div></section>
  <section class="section panel"><h2>Saved searches</h2>
  ${S.savedSearches.map(s=>`<p><strong>${esc(s.label)}</strong> <button class="btn btn-ghost" data-runsearch="${s.id}">Run</button> <button class="btn btn-ghost" data-delsearch="${s.id}">Delete</button></p>`).join("")||'<p class="muted">None yet — save one from Search.</p>'}</section>`;
  app.querySelectorAll("[data-runsearch]").forEach(b=>b.onclick=()=>{ const s=S.savedSearches.find(x=>x.id===b.dataset.runsearch);
    filters.q=s.q||""; filters.purpose=s.purpose||"all"; filters.maxPrice=s.maxPrice||""; go("search"); });
  app.querySelectorAll("[data-delsearch]").forEach(b=>b.onclick=()=>{ S.savedSearches=S.savedSearches.filter(x=>x.id!==b.dataset.delsearch); save(); render(); });
}
function vCompare(){
  const list=S.compare.map(prop).filter(Boolean);
  const rows=[["Price",p=>priceLabel(p)],["Area",p=>p.area],["Type",p=>p.type],["Beds",p=>p.beds],["Baths",p=>p.baths],
    ["Sq ft",p=>p.sqft.toLocaleString()],["$/sq ft",p=>money(Math.round(p.price/Math.max(p.sqft,1)))],
    ["Amenities",p=>p.amenities.join(", ")]];
  app.innerHTML=`<h1>Compare homes</h1><p class="muted">Up to 3 side by side.</p>
  ${list.length?`<div style="overflow:auto"><table><tr><th></th>${list.map(p=>`<th><img src="${p.photos[0]}" style="width:180px;height:110px;object-fit:cover;border-radius:10px"><br>${esc(p.title)}<br><button class="btn btn-ghost" data-cmp="${p.id}">Remove</button> <button class="btn btn-primary" data-open="${p.id}">View</button></th>`).join("")}</tr>
  ${rows.map(([l,f])=>`<tr><th>${l}</th>${list.map(p=>`<td>${esc(f(p))}</td>`).join("")}</tr>`).join("")}</table></div>`
  :`<div class="empty"><h3>Nothing to compare</h3><button class="btn btn-primary" data-nav="search">Browse homes</button></div>`}`;
}
function vMessages(){
  if(!activeThread && S.conversations[0]) activeThread=S.conversations[0].id;
  const c=S.conversations.find(x=>x.id===activeThread);
  app.innerHTML=`<h1>Messages</h1><p class="muted">Enquiries and chats with sellers, saved in this browser.</p>
  <div class="chat"><div>${S.conversations.map(x=>{const p=prop(x.propertyId);return `<button class="thread-btn ${x.id===activeThread?"on":""}" data-thread="${x.id}"><strong>${esc(p?p.title:"Property")}</strong><br><span class="muted">${esc(seller(x.sellerId).name)} ${x.unread?"· "+x.unread+" new":""}</span></button>`;}).join("")||'<div class="empty">No conversations yet.</div>'}</div>
  <div class="panel">${c?`<h3>${esc(prop(c.propertyId)?.title||"")}</h3>
    ${c.messages.map(m=>`<div class="bubble ${m.from==="buyer"?"me":""}">${esc(m.text)}<br><small>${esc(m.at)}</small></div>`).join("")}
    <textarea id="msgText" rows="2" placeholder="Write a message…"></textarea>
    <p><button class="btn btn-primary" id="sendMsg">Send</button></p>`:'<p class="muted">Pick a conversation.</p>'}</div></div>`;
  app.querySelectorAll("[data-thread]").forEach(b=>b.onclick=()=>{activeThread=b.dataset.thread;
    const t=S.conversations.find(x=>x.id===activeThread); if(t)t.unread=0; save(); render();});
  const sb=$("#sendMsg"); if(sb) sb.onclick=()=>{ const v=$("#msgText").value.trim(); if(!v)return;
    c.messages.push({from:S.role==="seller"?"seller":"buyer",text:v,at:"Just now"}); save(); render(); };
}

function vSell(){
  const steps=["Type & purpose","Location & price","Details & photos","Amenities & description","Preview & publish"];
  const w=wizard;
  let body="";
  if(wizardStep===0) body=`<label>Purpose</label><select id="w_purpose"><option value="sale">For sale</option><option value="rent">For rent</option></select>
    <label>Property type</label><select id="w_type"><option>house</option><option>apartment</option><option>plot</option><option>commercial</option></select>
    <label>Title</label><input id="w_title" value="${esc(w.title||"")}" placeholder="e.g. Bright 3-bed near Zilker Park">`;
  if(wizardStep===1) body=`<label>Area</label><input id="w_area" value="${esc(w.area||"Zilker")}">
    <label>City</label><input id="w_city" value="${esc(w.city||"Austin, TX")}">
    <label>Price $ <span class="muted">(monthly rent if renting)</span></label><input id="w_price" type="number" value="${w.price||""}" placeholder="575000">`;
  if(wizardStep===2) body=`<label>Beds</label><input id="w_beds" type="number" value="${w.beds||3}">
    <label>Baths</label><input id="w_baths" type="number" value="${w.baths||2}">
    <label>Sq ft</label><input id="w_sqft" type="number" value="${w.sqft||1600}">
    <label>Photo</label><select id="w_photo">${PHOTOS.map((ph,i)=>`<option value="${i}">Demo photo ${i+1}</option>`).join("")}</select>
    <p class="muted">Demo build uses stock photos. Real build uploads to Supabase Storage (see README).</p>`;
  if(wizardStep===3) body=`<label>Amenities</label><div class="checks">${AMEN_POOL.map(a=>`<label><input type="checkbox" class="w_amen" value="${a}"> ${a}</label>`).join("")}</div>
    <label>Description</label><textarea id="w_desc" rows="4">${esc(w.description||"")}</textarea>
    <p><button class="btn btn-ghost" id="aiDesc" type="button">✦ Write description for me (AI-assisted)</button></p>`;
  if(wizardStep===4) body=`<div class="panel"><h3>${esc(w.title||"Untitled")}</h3>
    <p>${esc(w.area||"")}, ${esc(w.city||"")} · ${w.purpose==="rent"?"For rent":"For sale"} · <strong>${money(w.price||0)}${w.purpose==="rent"?"/month":""}</strong></p>
    <p>${w.beds} bed · ${w.baths} bath · ${Number(w.sqft||0).toLocaleString()} sq ft</p><p>${esc(w.description||"")}</p>
    <p class="muted">Publishing sends the listing to Admin for approval. Switch role to Admin to approve it, then it appears in search.</p></div>`;
  app.innerHTML=`<h1>List a property</h1><p class="muted">Five easy steps. Draft is kept while you move between steps.</p>
  <div class="steps">${steps.map((s,i)=>`<span class="step ${i===wizardStep?"on":""}">${i+1}. ${s}</span>`).join("")}</div>
  <div class="panel">${body}
  <div class="card-actions">
    ${wizardStep>0?`<button class="btn btn-ghost" id="wBack">Back</button>`:""}
    ${wizardStep<4?`<button class="btn btn-primary" id="wNext">Continue</button>`
      :`<button class="btn btn-terra" id="wPublish">Publish for approval</button>`}
  </div></div>`;
  const collect=()=>{ ["purpose","type","title","area","city","price","beds","baths","sqft","photo","desc"].forEach(k=>{
      const el=document.getElementById("w_"+k); if(el) wizard[k==="desc"?"description":k]=el.value; });
    const am=[...document.querySelectorAll(".w_amen:checked")].map(x=>x.value); if(am.length) wizard.amenities=am; };
  const ai=$("#aiDesc"); if(ai) ai.onclick=()=>{ collect();
    $("#w_desc").value=`${wizard.title||"A lovely home"} in ${wizard.area||"Austin"} — ${wizard.beds||3} bedrooms, ${wizard.baths||2} bathrooms and ${Number(wizard.sqft||1600).toLocaleString()} sq ft of light, practical living space. ${(wizard.amenities||[]).join(", ")} included. Close to parks, schools and local cafés. ${wizard.purpose==="rent"?"Available now on a 12-month lease.":"A strong option for buyers wanting space and location."} (AI-assisted draft — edit freely.)`;
    toast("Description drafted. Edit it before publishing."); };
  const back=$("#wBack"); if(back) back.onclick=()=>{collect();wizardStep--;render();};
  const next=$("#wNext"); if(next) next.onclick=()=>{collect();
    if(wizardStep===0&&!wizard.title) return toast("Give your listing a title first.");
    if(wizardStep===1&&!+wizard.price) return toast("Enter a price first.");
    wizardStep++; render();};
  const pub=$("#wPublish"); if(pub) pub.onclick=()=>{ collect();
    const p={id:uid("p"),title:wizard.title||"Untitled home",area:wizard.area||"Austin",city:wizard.city||"Austin, TX",
      purpose:wizard.purpose||"sale",type:wizard.type||"house",price:+wizard.price||0,beds:+wizard.beds||0,baths:+wizard.baths||0,
      sqft:+wizard.sqft||1000,sellerId:"s1",status:"pending",featured:false,
      photos:[PHOTOS[+wizard.photo||0],PHOTOS[4],PHOTOS[9]],amenities:wizard.amenities||["Garden","AC"],
      furnishing:"Unfurnished",yearBuilt:2005,views:0,favouritesCount:0,listedDaysAgo:0,x:50,y:50,
      deposit:wizard.purpose==="rent"?+wizard.price:null,leaseTerm:wizard.purpose==="rent"?"12 months":null,
      availableFrom:wizard.purpose==="rent"?"2027-01-05":null,billsIncluded:false,
      description:wizard.description||"",priceHistory:[{label:"Listed",price:+wizard.price||0}]};
    S.properties.unshift(p); notify("New listing pending approval: "+p.title); save();
    wizard={}; wizardStep=0; toast("Published for approval. Switch to Admin to approve it."); go("dashboard"); };
}
function listingTable(list,admin){
  if(!list.length) return `<div class="empty">Nothing here yet.</div>`;
  return `<div style="overflow:auto"><table><tr><th>Property</th><th>Price</th><th>Status</th><th>Views</th><th>Actions</th></tr>
  ${list.map(p=>`<tr><td><strong>${esc(p.title)}</strong><br><span class="muted">${esc(p.area)} · ${p.purpose}</span></td>
    <td>${priceLabel(p)}</td><td>${statusPill(p)}</td><td>${p.views}</td>
    <td><div class="card-actions">
      <button class="btn btn-ghost" data-open="${p.id}">View</button>
      ${admin&&p.status==="pending"?`<button class="btn btn-primary" data-approve="${p.id}">Approve</button><button class="btn btn-danger" data-reject="${p.id}">Reject</button>`:""}
      ${!admin?`<button class="btn btn-ghost" data-pause="${p.id}">${p.status==="paused"?"Resume":"Pause"}</button>
      <button class="btn btn-ghost" data-sold="${p.id}">Mark ${p.purpose==="rent"?"rented":"sold"}</button>
      <button class="btn btn-ghost" data-feature="${p.id}">★ Feature</button>
      <button class="btn btn-ghost" data-price="${p.id}">Drop price 2%</button>
      <button class="btn btn-danger" data-del="${p.id}">Delete</button>`:""}
    </div></td></tr>`).join("")}</table></div>`;
}
function vDashboard(){
  if(S.role==="admin") return vAdmin();
  if(S.role==="seller") return vSellerDash();
  app.innerHTML=`<h1>Buyer dashboard</h1><p class="muted">Your saved homes, viewings, offers and searches.</p>
  <div class="kpis">
    <div class="kpi"><b>${S.favourites.length}</b>Favourites</div>
    <div class="kpi"><b>${S.viewings.length}</b>Viewings</div>
    <div class="kpi"><b>${S.offers.length}</b>Offers</div>
    <div class="kpi"><b>${S.savedSearches.length}</b>Saved searches</div></div>
  <section class="section panel"><h2>Your viewings</h2>
  ${S.viewings.map(v=>`<p><strong>${esc(prop(v.propertyId)?.title||"")}</strong> — ${v.date} ${v.time} · <span class="pill">${v.status}</span>
    ${v.status==="pending"?`<button class="btn btn-ghost" data-cancelview="${v.id}">Cancel</button>`:""}</p>`).join("")||'<p class="muted">No viewings yet.</p>'}</section>
  <section class="section panel"><h2>Your offers</h2>
  ${S.offers.map(o=>`<p><strong>${esc(prop(o.propertyId)?.title||"")}</strong> — ${money(o.amount)} · <span class="pill">${o.status}</span> ${o.counter?"· Counter: "+money(o.counter):""} <span class="muted">${esc(o.conditions||"")}</span></p>`).join("")||'<p class="muted">No offers yet.</p>'}</section>
  <section class="section"><h2>Favourites</h2><div class="grid">${S.favourites.map(prop).filter(Boolean).map(card).join("")}</div></section>`;
  app.querySelectorAll("[data-cancelview]").forEach(b=>b.onclick=()=>{ const v=S.viewings.find(x=>x.id===b.dataset.cancelview);
    v.status="cancelled"; save(); toast("Viewing cancelled."); render(); });
}
function vSellerDash(){
  const mine=S.properties.filter(p=>p.sellerId==="s1");
  const views=mine.reduce((a,p)=>a+p.views,0), favs=mine.reduce((a,p)=>a+p.favouritesCount,0);
  const maxV=Math.max(...mine.map(p=>p.views),1);
  app.innerHTML=`<h1>Seller dashboard</h1><p class="muted">Maya Chen · Chen Homes Austin · Plan: <strong>${esc(S.plan)}</strong> · Featured credits: ${S.featuredCredits}</p>
  <div class="kpis"><div class="kpi"><b>${mine.filter(p=>p.status==="active").length}</b>Active listings</div>
  <div class="kpi"><b>${views.toLocaleString()}</b>Total views</div>
  <div class="kpi"><b>${S.conversations.length}</b>Conversations</div>
  <div class="kpi"><b>${S.viewings.filter(v=>v.status==="pending").length}</b>Pending viewings</div></div>
  <p><button class="btn btn-terra" data-nav="sell">+ Add property</button> <button class="btn btn-ghost" data-nav="plans">Upgrade plan</button></p>
  <section class="section"><h2>My listings</h2>${listingTable(mine,false)}</section>
  <section class="section panel"><h2>Performance</h2>
    ${mine.slice(0,6).map(p=>`<div class="bar-row"><span>${esc(p.area)}</span><div class="bar"><i style="width:${Math.round(p.views/maxV*100)}%"></i></div><span>${p.views}</span></div>`).join("")}
    <p class="muted">Funnel: ${views.toLocaleString()} views → ${favs} favourites → ${S.conversations.length} conversations → ${S.offers.length} offers.</p></section>
  <section class="section panel"><h2>Viewing requests</h2>
  ${S.viewings.map(v=>`<p><strong>${esc(prop(v.propertyId)?.title||"")}</strong> — ${esc(v.buyer)} · ${v.date} ${v.time} · <span class="pill">${v.status}</span>
    ${v.status==="pending"?`<button class="btn btn-primary" data-vapprove="${v.id}">Approve</button> <button class="btn btn-danger" data-vdecline="${v.id}">Decline</button>`:""}</p>`).join("")||'<p class="muted">None.</p>'}</section>
  <section class="section panel"><h2>Offers received</h2>
  ${S.offers.map(o=>`<p><strong>${esc(prop(o.propertyId)?.title||"")}</strong> — ${money(o.amount)} from ${esc(o.buyer)} · <span class="pill">${o.status}</span>
    ${o.status==="pending"?`<button class="btn btn-primary" data-oaccept="${o.id}">Accept</button>
    <button class="btn btn-ghost" data-ocounter="${o.id}">Counter +2%</button>
    <button class="btn btn-danger" data-odecline="${o.id}">Decline</button>`:""}</p>`).join("")||'<p class="muted">None.</p>'}</section>
  <section class="section panel"><h2>Team</h2>${S.team.map(t=>`<p>${esc(t.name)} — <span class="muted">${esc(t.role)}</span></p>`).join("")}
  <label>Invite teammate</label><input id="teamName" placeholder="Name"><p><button class="btn btn-ghost" id="teamBtn">Invite (demo)</button></p></section>`;
  const decide=(id,status,extra)=>{ const o=S.offers.find(x=>x.id===id); o.status=status; Object.assign(o,extra||{});
    notify("Offer "+status+" for "+(prop(o.propertyId)?.title||"property")); save(); toast("Offer "+status+". Buyer notified."); render(); };
  app.querySelectorAll("[data-oaccept]").forEach(b=>b.onclick=()=>decide(b.dataset.oaccept,"accepted"));
  app.querySelectorAll("[data-odecline]").forEach(b=>b.onclick=()=>decide(b.dataset.odecline,"declined"));
  app.querySelectorAll("[data-ocounter]").forEach(b=>b.onclick=()=>{ const o=S.offers.find(x=>x.id===b.dataset.ocounter);
    decide(o.id,"countered",{counter:Math.round(o.amount*1.02)}); });
  app.querySelectorAll("[data-vapprove]").forEach(b=>b.onclick=()=>{ const v=S.viewings.find(x=>x.id===b.dataset.vapprove);
    v.status="approved"; notify("Viewing approved: "+(prop(v.propertyId)?.title||"")); save(); toast("Viewing approved. Buyer notified."); render(); });
  app.querySelectorAll("[data-vdecline]").forEach(b=>b.onclick=()=>{ const v=S.viewings.find(x=>x.id===b.dataset.vdecline);
    v.status="declined"; save(); toast("Viewing declined."); render(); });
  $("#teamBtn").onclick=()=>{ const n=$("#teamName").value.trim(); if(!n)return toast("Enter a name.");
    S.team.push({name:n,role:"Agent"}); save(); toast(n+" invited (demo)."); render(); };
}
function vAdmin(){
  const pending=S.properties.filter(p=>p.status==="pending");
  app.innerHTML=`<h1>Admin</h1><p class="muted">Moderate listings, verify sellers, review reports.</p>
  <div class="kpis"><div class="kpi"><b>${S.properties.length}</b>Listings</div>
  <div class="kpi"><b>${pending.length}</b>Pending approval</div>
  <div class="kpi"><b>${S.conversations.length}</b>Conversations</div>
  <div class="kpi"><b>${money(S.payments.reduce((a,p)=>a+p.amount,0))}</b>Plan revenue (simulated)</div></div>
  <section class="section"><h2>Pending listings</h2>${listingTable(pending,true)}</section>
  <section class="section"><h2>All listings</h2>${listingTable(S.properties,true)}</section>
  <section class="section panel"><h2>Sellers</h2>
  ${SELLERS.map(s=>`<p><strong>${esc(s.name)}</strong> · ${esc(s.agency)} · ${s.verified?"✓ Verified":"Not verified"}
    ${s.verified?"":`<button class="btn btn-ghost" data-verify="${s.id}">Verify</button>`}</p>`).join("")}</section>
  <section class="section panel"><h2>Reports</h2>
  ${S.reports.map(r=>`<p>${esc(prop(r.propertyId)?.title||"Listing")} — ${esc(r.reason)} · <span class="pill">${r.status}</span>
    <button class="btn btn-ghost" data-reportdone="${r.id}">Mark resolved</button></p>`).join("")||'<p class="muted">No reports.</p>'}</section>`;
  app.querySelectorAll("[data-verify]").forEach(b=>b.onclick=()=>{ seller(b.dataset.verify).verified=true; toast("Seller verified."); render(); });
  app.querySelectorAll("[data-reportdone]").forEach(b=>b.onclick=()=>{ S.reports.find(r=>r.id===b.dataset.reportdone).status="resolved"; save(); render(); });
}
function vPlans(){
  const plans=[["Free",0,"1 active listing · Standard search placement"],
    ["Seller Pro",49,"10 active listings · 3 featured credits/mo · Analytics"],
    ["Agency",149,"Unlimited listings · Team seats · Verified badge · 10 featured credits/mo"]];
  app.innerHTML=`<h1>Seller plans</h1><p class="muted">Current plan: <strong>${esc(S.plan)}</strong> · Featured credits: ${S.featuredCredits}. Payments are simulated in this demo.</p>
  <div class="grid">${plans.map(([n,price,feat])=>`<div class="panel"><h2>${n}</h2><div class="price">${money(price)}<span class="muted">/mo</span></div>
    <p>${feat}</p><button class="btn ${S.plan===n?"btn-ghost":"btn-primary"}" data-plan="${n}" data-price="${price}" ${S.plan===n?"disabled":""}>${S.plan===n?"Current plan":"Choose "+n+" (simulated payment)"}</button></div>`).join("")}</div>
  <section class="section panel"><h2>Billing history</h2>
  ${S.payments.map(p=>`<p>${esc(p.label)} — ${money(p.amount)} · ${esc(p.at)} <span class="muted">(simulated)</span></p>`).join("")||'<p class="muted">No payments yet.</p>'}</section>`;
  app.querySelectorAll("[data-plan]").forEach(b=>b.onclick=()=>{ S.plan=b.dataset.plan;
    S.featuredCredits += b.dataset.plan==="Agency"?10:b.dataset.plan==="Seller Pro"?3:0;
    S.payments.unshift({label:b.dataset.plan+" plan",amount:+b.dataset.price,at:"Today"});
    notify("Plan changed to "+S.plan+" (simulated payment)"); save(); toast("Plan updated to "+S.plan+" (simulated payment)."); render(); });
}
function vNotifications(){
  app.innerHTML=`<h1>Notifications</h1>
  ${S.notifications.map(n=>`<div class="panel"><p>${n.read?"":"<strong>New · </strong>"}${esc(n.text)} <span class="muted">${esc(n.at)}</span></p></div>`).join("")||'<div class="empty">No notifications.</div>'}
  <button class="btn btn-primary" id="readAll">Mark all read</button>`;
  $("#readAll").onclick=()=>{ S.notifications.forEach(n=>n.read=true); save(); render(); };
}

// ---------- Router & global actions ----------
function go(v){ view=v; render(); window.scrollTo({top:0}); }
function render(){
  document.body.classList.toggle("landing", view==="home");
  document.body.classList.toggle("appview", view!=="home");
  badges();
  document.querySelectorAll(".mainnav button").forEach(b=>b.classList.toggle("active",b.dataset.nav===view));
  ({home:vHome,search:vSearch,detail:vDetail,favourites:vFavourites,compare:vCompare,messages:vMessages,
    sell:vSell,dashboard:vDashboard,plans:vPlans,notifications:vNotifications}[view]||vHome)();
  bindCommon();
}
function bindCommon(){
  app.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>go(b.dataset.nav));
  app.querySelectorAll("[data-area]").forEach(b=>b.onclick=()=>{filters.q=b.dataset.area;go("search");});
  app.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{currentId=b.dataset.open;galleryIdx=0;go("detail");});
  app.querySelectorAll("[data-fav]").forEach(b=>b.onclick=()=>{ const id=b.dataset.fav;
    S.favourites = S.favourites.includes(id) ? S.favourites.filter(x=>x!==id) : [...S.favourites,id];
    save(); toast(S.favourites.includes(id)?"Saved to favourites.":"Removed from favourites."); render(); });
  app.querySelectorAll("[data-cmp]").forEach(b=>b.onclick=()=>{ const id=b.dataset.cmp;
    if(S.compare.includes(id)) S.compare=S.compare.filter(x=>x!==id);
    else if(S.compare.length>=3) return toast("Compare holds up to 3 homes. Remove one first.");
    else S.compare.push(id);
    save(); render(); });
  app.querySelectorAll("[data-approve]").forEach(b=>b.onclick=()=>{ const p=prop(b.dataset.approve); p.status="active";
    notify("Listing approved and live: "+p.title); save(); toast("Approved — now live in search."); render(); });
  app.querySelectorAll("[data-reject]").forEach(b=>b.onclick=()=>{ const p=prop(b.dataset.reject); p.status="paused";
    save(); toast("Listing rejected and paused."); render(); });
  app.querySelectorAll("[data-pause]").forEach(b=>b.onclick=()=>{ const p=prop(b.dataset.pause);
    p.status=p.status==="paused"?"active":"paused"; save(); render(); });
  app.querySelectorAll("[data-sold]").forEach(b=>b.onclick=()=>{ const p=prop(b.dataset.sold); p.status="sold";
    notify(p.title+" marked "+(p.purpose==="rent"?"rented":"sold")); save(); toast("Marked as "+(p.purpose==="rent"?"rented":"sold")+"."); render(); });
  app.querySelectorAll("[data-feature]").forEach(b=>b.onclick=()=>{ const p=prop(b.dataset.feature);
    if(p.featured) return toast("Already featured.");
    if(S.featuredCredits<=0) return toast("No featured credits. Upgrade on the Plans page.");
    S.featuredCredits--; p.featured=true; save(); toast("Featured. Credits left: "+S.featuredCredits); render(); });
  app.querySelectorAll("[data-price]").forEach(b=>b.onclick=()=>{ const p=prop(b.dataset.price);
    p.price=Math.round(p.price*0.98); p.priceHistory.push({label:"Price drop",price:p.price});
    if(S.favourites.includes(p.id)) notify("Price drop: "+p.title+" now "+priceLabel(p));
    save(); toast("Price dropped to "+priceLabel(p)); render(); });
  app.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{ if(!confirm("Delete this listing?"))return;
    S.properties=S.properties.filter(p=>p.id!==b.dataset.del); save(); toast("Listing deleted."); render(); });
}
document.querySelectorAll("[data-nav]").forEach(b=>b.addEventListener("click",e=>{e.preventDefault();go(b.dataset.nav);}));
$("#roleSelect").onchange=e=>{ S.role=e.target.value; save(); toast("Viewing as "+S.role+". Same saved data, different dashboard."); go("dashboard"); };
$("#bellBtn").onclick=()=>go("notifications");
$("#resetBtn").onclick=()=>{ if(!confirm("Reset all demo data?"))return; S=seedState(); save(); go("home"); toast("Demo data reset."); };
document.querySelectorAll("[data-purpose-nav]").forEach(b=>b.addEventListener("click",()=>{
  filters.purpose=b.dataset.purposeNav; filters.q=""; go("search"); }));
document.querySelectorAll("[data-anchor]").forEach(b=>b.addEventListener("click",()=>{
  const id=b.dataset.anchor;
  const scroll=()=>{ const el=document.getElementById(id); if(el) el.scrollIntoView({behavior:"smooth",block:"start"}); };
  if(view!=="home"){ go("home"); setTimeout(scroll,60); } else scroll(); }));
render();
