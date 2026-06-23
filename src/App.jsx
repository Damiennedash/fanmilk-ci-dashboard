import { useState, useEffect, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, CartesianGrid, Legend
} from "recharts";

// ═══════════════════════════════════════════════════════════════
//  CONFIG
// ═══════════════════════════════════════════════════════════════
const APPS_SCRIPT_URL = import.meta.env.VITE_APPS_SCRIPT_URL || "";

// ─── COLORS — Orange & Green (Côte d'Ivoire flag) ──────────────
const C = {
  primary:  "#E65100",   // orange CI
  primaryL: "#FF8A50",
  green:    "#1B5E20",
  greenL:   "#388E3C",
  blue:     "#1565C0",
  purple:   "#6A1B9A",
  red:      "#B71C1C",
  gold:     "#F57F17",
  bg:       "#FFF8F5",
  card:     "#FFFFFF",
  border:   "#FFE0CC",
  text:     "#1A1A1A",
  muted:    "#757575",
};

// ─── DEMO DATA ─────────────────────────────────────────────────
const DEMO = {
  vendors: [
    { nom:"Kouassi A.", depot:"ABIDJAN NORD",  ventes:112000, fanxtra:62, fanchoco:40, fanvanille:20, jours:27, prev_ventes:95000 },
    { nom:"Adjoua B.",  depot:"ABIDJAN SUD",   ventes:98000,  fanxtra:55, fanchoco:35, fanvanille:18, jours:25, prev_ventes:88000 },
    { nom:"Konan C.",   depot:"BOUAKE",         ventes:85000,  fanxtra:48, fanchoco:30, fanvanille:15, jours:24, prev_ventes:76000 },
    { nom:"Aya D.",     depot:"YAMOUSSOUKRO",   ventes:73000,  fanxtra:40, fanchoco:25, fanvanille:12, jours:23, prev_ventes:65000 },
    { nom:"Bamba E.",   depot:"SAN-PEDRO",      ventes:61000,  fanxtra:34, fanchoco:20, fanvanille:10, jours:22, prev_ventes:54000 },
  ],
  weekly: [
    {sem:"W1",qpvd:115},{sem:"W2",qpvd:122},{sem:"W3",qpvd:130},
    {sem:"W4",qpvd:138},{sem:"W5",qpvd:145},{sem:"W6",qpvd:152},{sem:"W7",qpvd:158},
  ],
  today: {
    nb_declarations:10, vendors_actifs:8,
    ventes_total:54000, fanxtra_total:44, fanchoco_total:28, fanvan_total:14,
    last_declarations: []
  },
  morning_vs_evening: {
    morning: { declarations:6, ventes:32000, avg:5333 },
    evening: { declarations:4, ventes:22000, avg:5500 },
  },
  hotspots: [
    {lieu:"Marché",count:8},{lieu:"Ecole",count:5},{lieu:"Carrefour",count:4},
    {lieu:"Gare",count:3},{lieu:"Quartier",count:2}
  ],
  problems: [],
  prime: [],
};

// ─── HELPERS ───────────────────────────────────────────────────
const fmt  = n => n >= 1000 ? (n/1000).toFixed(0)+"k" : String(n);
const pct  = (a,b) => b===0 ? 0 : Math.round((a/b)*100);
const grow = (a,b) => b===0 ? 0 : Math.round(((a-b)/b)*100);
const TARGET = 132;

// ─── ATOMS ─────────────────────────────────────────────────────
const Badge = ({color, children}) => (
  <span style={{
    background:color+"22", color, fontWeight:700, fontSize:11,
    padding:"3px 9px", borderRadius:99, border:`1px solid ${color}44`,
    whiteSpace:"nowrap", display:"inline-block"
  }}>{children}</span>
);

const Bar2 = ({value, max, color}) => (
  <div style={{background:"#f0e6df",borderRadius:99,height:8,overflow:"hidden",marginTop:5}}>
    <div style={{width:`${Math.min(100,pct(value,max||1))}%`,
      background:color,height:"100%",borderRadius:99,transition:"width .6s"}}/>
  </div>
);

const Heading = ({children}) => (
  <div style={{fontSize:11,fontWeight:700,color:C.primary,textTransform:"uppercase",
    letterSpacing:1.4,paddingBottom:8,borderBottom:`2px solid ${C.border}`,marginBottom:14}}>
    {children}
  </div>
);

const KpiCard = ({label,value,sub,accent,icon}) => (
  <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,
    padding:"12px 14px",borderTop:`4px solid ${accent||C.primary}`,
    flex:"1 1 130px",minWidth:0}}>
    <div style={{fontSize:10,color:C.muted,fontWeight:700,textTransform:"uppercase",
      letterSpacing:.8,marginBottom:4}}>{icon} {label}</div>
    <div style={{fontSize:22,fontWeight:900,color:C.text,lineHeight:1.1}}>{value}</div>
    {sub && <div style={{fontSize:11,color:C.muted,marginTop:3,lineHeight:1.3}}>{sub}</div>}
  </div>
);

// ═══════════════════════════════════════════════════════════════
//  MAIN APP
// ═══════════════════════════════════════════════════════════════
export default function App() {
  const [data,     setData]     = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [isDemo,   setIsDemo]   = useState(false);
  const [tab,      setTab]      = useState("overview");
  const [lastSync, setLastSync] = useState(null);

  const nowStr = new Date().toLocaleDateString("en-GB",{
    weekday:"long", day:"2-digit", month:"long", year:"numeric"
  });

  const loadData = useCallback(async () => {
    setLoading(true); setError(null);
    if (!APPS_SCRIPT_URL) {
      await new Promise(r => setTimeout(r, 500));
      setData(DEMO); setIsDemo(true); setLoading(false);
      setLastSync(new Date()); return;
    }
    try {
      const res  = await fetch(APPS_SCRIPT_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setData(json); setIsDemo(false); setLastSync(new Date());
    } catch(e) {
      setError(e.message); setData(DEMO); setIsDemo(true);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    const t = setInterval(loadData, 5 * 60 * 1000);
    return () => clearInterval(t);
  }, [loadData]);

  // ── Aggregates ───────────────────────────────────────────────
  const vendors     = data?.vendors ?? [];
  const weekly      = (data?.weekly ?? []).map(w => ({...w, target:TARGET}));
  const today       = data?.today   ?? {};
  const hotspots    = data?.hotspots ?? [];
  const mve         = data?.morning_vs_evening ?? {};
  const problems    = data?.problems ?? [];
  const ranked      = [...vendors].sort((a,b) => b.ventes - a.ventes);
  const totalVentes = vendors.reduce((s,v) => s+v.ventes,    0);
  const totalXtra   = vendors.reduce((s,v) => s+v.fanxtra,   0);
  const totalChoco  = vendors.reduce((s,v) => s+v.fanchoco,  0);
  const totalVan    = vendors.reduce((s,v) => s+v.fanvanille,0);
  const totalSku    = totalXtra + totalChoco + totalVan;
  const avgJours    = vendors.length ? Math.round(vendors.reduce((s,v)=>s+v.jours,0)/vendors.length) : 0;
  const avgQPVD     = vendors.length ? Math.round(totalSku / vendors.length) : 0;

  const barData = ranked.map(v => ({
    name:"Sales k", nom:v.nom.split(" ")[0],
    "Sales (k CFA)": Math.round(v.ventes/1000),
    "Units": v.fanxtra+v.fanchoco+v.fanvanille,
  }));

  // ── Loading ───────────────────────────────────────────────────
  if (loading) return (
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",
      flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16}}>
      <div style={{fontSize:48}}>🍦</div>
      <div style={{fontWeight:700,color:C.primary,fontSize:16}}>Loading Scorecard…</div>
      <div style={{width:180,height:4,background:"#ffd5bb",borderRadius:99,overflow:"hidden"}}>
        <div style={{width:"60%",height:"100%",background:C.primary,borderRadius:99,
          animation:"pulse 1s infinite alternate"}}/>
      </div>
      <style>{`@keyframes pulse{from{opacity:.4}to{opacity:1}}`}</style>
    </div>
  );

  const TABS = [
    {id:"overview",     label:"📊 Overview"},
    {id:"vendors",      label:"🏆 Vendors"},
    {id:"today",        label:"⚡ Today"},
    {id:"performance",  label:"🎯 Performance"},
  ];

  return (
    <div style={{fontFamily:"'Segoe UI',system-ui,sans-serif",background:C.bg,
      minHeight:"100vh",color:C.text,maxWidth:"100vw",overflowX:"hidden"}}>

      {/* ── HEADER ─────────────────────────────────────────── */}
      <div style={{
        background:`linear-gradient(135deg, #E65100 0%, #BF360C 50%, #1B5E20 100%)`,
        padding:"14px 16px",display:"flex",alignItems:"center",
        justifyContent:"space-between",position:"sticky",top:0,zIndex:100,
        boxShadow:"0 2px 12px #00000033"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{background:"#fff",borderRadius:8,padding:"4px 10px",
            fontWeight:900,fontSize:16,color:C.primary,letterSpacing:-.5}}>
            FAN<span style={{color:C.green}}>MILK</span>
          </div>
          <div>
            <div style={{color:"#fff",fontWeight:700,fontSize:13}}>
              CÔTE D'IVOIRE · VENDOR SCORECARD
            </div>
            <div style={{color:"#ffccaa",fontSize:10}}>{nowStr}</div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          {isDemo && (
            <span style={{background:"#ffffff33",color:"#fff",fontSize:10,
              fontWeight:700,padding:"3px 8px",borderRadius:99}}>DEMO</span>
          )}
          {lastSync && !isDemo && (
            <span style={{color:"#ffccaa",fontSize:10}}>
              Synced {lastSync.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}
            </span>
          )}
          <button onClick={loadData} style={{background:"#ffffff22",border:"none",
            borderRadius:8,padding:"6px 12px",color:"#fff",fontSize:13,
            fontWeight:700,cursor:"pointer"}}>↻</button>
          <span style={{fontSize:20}}>🇨🇮</span>
        </div>
      </div>

      {/* ── BANNERS ────────────────────────────────────────── */}
      {error && (
        <div style={{background:"#fef2f2",borderBottom:"1px solid #fecaca",
          padding:"10px 16px",fontSize:12,color:C.red}}>
          ⚠️ Could not load Sheet ({error}). Showing demo data.
        </div>
      )}
      {isDemo && !error && (
        <div style={{background:"#fff3e0",borderBottom:"1px solid #ffcc80",
          padding:"10px 16px",fontSize:12,color:"#e65100"}}>
          🛠 Demo mode — Set <strong>VITE_APPS_SCRIPT_URL</strong> in Vercel to load live data.
        </div>
      )}

      {/* ── TABS ───────────────────────────────────────────── */}
      <div style={{background:"#fff",borderBottom:`1px solid ${C.border}`,
        display:"flex",overflowX:"auto",position:"sticky",top:58,zIndex:99}}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{flex:1,background:"none",border:"none",padding:"12px 8px",
              cursor:"pointer",fontSize:12,fontWeight:700,whiteSpace:"nowrap",
              color:tab===t.id?C.primary:C.muted,minWidth:90,
              borderBottom:tab===t.id?`3px solid ${C.primary}`:"3px solid transparent"}}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── CONTENT ────────────────────────────────────────── */}
      <div style={{padding:"14px 12px",display:"flex",flexDirection:"column",gap:14}}>

        {/* ══ OVERVIEW ══════════════════════════════════════ */}
        {tab==="overview" && (<>
          <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
            <KpiCard label="Total Sales MTD"    value={`${fmt(totalVentes)} CFA`} sub="All zones"          accent={C.primary} icon="💰"/>
            <KpiCard label="Avg QPVD"           value={avgQPVD}                   sub={`Target: ${TARGET}/day`} accent={C.green}   icon="📦"/>
            <KpiCard label="Avg Days Worked"    value={`${avgJours}d`}            sub="Target: 27+/mo"     accent={C.gold}    icon="📅"/>
            <KpiCard label="Satisfaction"       value="95%"                       sub="Monthly survey"     accent={C.greenL}  icon="⭐"/>
          </div>
          <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
            <KpiCard label="Active Vendors"     value={vendors.length}            sub="This month"         accent={C.primaryL} icon="👤"/>
            <KpiCard label="Total Units"        value={totalSku}                  sub={`Xtra ${totalXtra} · Choco ${totalChoco} · Van. ${totalVan}`} accent={C.purple} icon="🍦"/>
            <KpiCard label="Equipment Downtime" value="0d"                        sub="0h lost"            accent={C.green}   icon="⚙️"/>
            <KpiCard label="QPVD vs Target"     value={`${pct(avgQPVD,TARGET)}%`} sub={`${avgQPVD}/${TARGET}`} accent={avgQPVD>=TARGET?C.green:C.gold} icon="🎯"/>
          </div>

          {/* Weekly QPVD Chart */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
            <Heading>📈 Weekly QPVD Trend</Heading>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={weekly} margin={{left:-10,right:10}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffe0cc"/>
                <XAxis dataKey="sem" tick={{fontSize:10}}/>
                <YAxis tick={{fontSize:10}} domain={[80,"auto"]}/>
                <Tooltip/>
                <Legend wrapperStyle={{fontSize:11}}/>
                <Line type="monotone" dataKey="qpvd"   stroke={C.primary} strokeWidth={2.5} dot={{r:3}} name="QPVD"/>
                <Line type="monotone" dataKey="target" stroke={C.green}   strokeWidth={1.5} strokeDasharray="5 4" dot={false} name="Target"/>
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* SKU Breakdown */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
            <Heading>🍦 SKU Breakdown</Heading>
            {[
              {label:"FanXtra",   val:totalXtra,  color:C.primary},
              {label:"FanChoco",  val:totalChoco, color:C.purple},
              {label:"FanVanille",val:totalVan,   color:C.gold},
            ].map(({label,val,color}) => (
              <div key={label} style={{marginBottom:12}}>
                <div style={{display:"flex",justifyContent:"space-between",
                  fontSize:12,fontWeight:700,color}}>
                  <span>{label}</span>
                  <span>{val} units · {pct(val,totalSku||1)}%</span>
                </div>
                <Bar2 value={val} max={totalSku||1} color={color}/>
              </div>
            ))}
          </div>

          {/* Morning vs Evening */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
            <Heading>🌅 Morning vs Evening</Heading>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              {[
                {label:"🌄 Morning",data:mve.morning,color:C.gold},
                {label:"🌙 Evening",data:mve.evening,color:C.primary},
              ].map(({label,data:d,color}) => (
                <div key={label} style={{background:"#f9f9f9",borderRadius:10,padding:"12px",
                  borderLeft:`4px solid ${color}`}}>
                  <div style={{fontWeight:700,fontSize:12,color,marginBottom:8}}>{label}</div>
                  {[
                    ["Declarations", d?.declarations??0],
                    ["Sales", `${fmt(d?.ventes??0)} CFA`],
                    ["Avg / decl.", `${fmt(d?.avg??0)} CFA`],
                  ].map(([l,v]) => (
                    <div key={l} style={{display:"flex",justifyContent:"space-between",
                      fontSize:11,marginBottom:4}}>
                      <span style={{color:C.muted}}>{l}</span>
                      <span style={{fontWeight:700}}>{v}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* Hotspots */}
          {hotspots.length > 0 && (
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
              <Heading>📍 Top Sales Locations</Heading>
              {hotspots.slice(0,6).map((h,i) => (
                <div key={i} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                  <span style={{fontSize:16,width:24,textAlign:"center"}}>
                    {["🥇","🥈","🥉","4️⃣","5️⃣","6️⃣"][i]}
                  </span>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",justifyContent:"space-between",
                      fontSize:12,fontWeight:700,marginBottom:3}}>
                      <span>{h.lieu}</span>
                      <span style={{color:C.primary}}>{h.count} visits</span>
                    </div>
                    <Bar2 value={h.count} max={hotspots[0]?.count||1} color={C.primary}/>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Picture of Success */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
            <Heading>🎯 Picture of Success</Heading>
            {[
              {goal:`QPVD ≥ ${TARGET} units/day (current: ${avgQPVD})`, ok:avgQPVD>=TARGET},
              {goal:"Zero equipment downtime",                            ok:true},
              {goal:`Vendors active ≥ 27d/mo (current: ${avgJours}d)`,  ok:avgJours>=27},
              {goal:"QPVD > 200 units/day (stretch)",                    ok:avgQPVD>=200},
              {goal:"Vendor satisfaction ≥ 90%",                         ok:true},
            ].map(({goal,ok},i) => (
              <div key={i} style={{display:"flex",alignItems:"flex-start",gap:10,
                padding:"9px 12px",borderRadius:8,marginBottom:8,
                background:ok?"#f0fdf4":"#fff8f5",
                border:`1px solid ${ok?"#bbf7d0":"#ffd5bb"}`}}>
                <span style={{fontSize:16,flexShrink:0}}>{ok?"✅":"🔵"}</span>
                <span style={{fontSize:12,lineHeight:1.4}}>{goal}</span>
              </div>
            ))}
          </div>
        </>)}

        {/* ══ VENDORS ═══════════════════════════════════════ */}
        {tab==="vendors" && (<>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
            <Heading>🏆 Vendor League — Sales & Units</Heading>
            <ResponsiveContainer width="100%" height={ranked.length*52+40}>
              <BarChart data={barData} layout="vertical" margin={{left:0,right:10}}>
                <XAxis type="number" tick={{fontSize:10}}/>
                <YAxis type="category" dataKey="nom" tick={{fontSize:11}} width={65}/>
                <Tooltip/>
                <Legend wrapperStyle={{fontSize:11}}/>
                <Bar dataKey="Sales (k CFA)" fill={C.primary} radius={[0,4,4,0]}/>
                <Bar dataKey="Units"         fill={C.green}   radius={[0,4,4,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {ranked.map((v,i) => {
            const pieces = v.fanxtra+v.fanchoco+v.fanvanille;
            const g      = grow(v.ventes, v.prev_ventes||0);
            const medal  = ["🥇","🥈","🥉"][i] ?? `${i+1}`;
            return (
              <div key={i} style={{background:C.card,border:`1px solid ${C.border}`,
                borderRadius:12,padding:"14px",
                borderLeft:`4px solid ${i===0?C.gold:i===1?"#9ca3af":i===2?"#cd7f32":C.border}`}}>
                <div style={{display:"flex",justifyContent:"space-between",
                  alignItems:"center",marginBottom:10}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}>
                    <span style={{fontSize:20}}>{medal}</span>
                    <div>
                      <div style={{fontWeight:800,fontSize:14}}>{v.nom}</div>
                      <div style={{fontSize:11,color:C.muted}}>{v.depot}</div>
                    </div>
                  </div>
                  <Badge color={g>=0?C.green:C.red}>{g>=0?"+":""}{g}%</Badge>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6}}>
                  {[
                    {l:"Sales",   v2:`${fmt(v.ventes)}F`,  c:C.primary},
                    {l:"Units",   v2:pieces,                c:C.green},
                    {l:"Days",    v2:<Badge color={v.jours>=27?C.green:C.gold}>{v.jours}d</Badge>, c:null},
                    {l:"FanXtra", v2:v.fanxtra,             c:C.purple},
                  ].map(({l,v2,c}) => (
                    <div key={l} style={{textAlign:"center",background:"#fff8f5",
                      borderRadius:8,padding:"6px 4px"}}>
                      <div style={{fontSize:9,color:C.muted,fontWeight:700,
                        textTransform:"uppercase",marginBottom:3}}>{l}</div>
                      <div style={{fontSize:13,fontWeight:800,color:c||C.text}}>{v2}</div>
                    </div>
                  ))}
                </div>
                <div style={{marginTop:10,display:"flex",gap:8,flexWrap:"wrap"}}>
                  <Badge color={C.primary}>Xtra {v.fanxtra}</Badge>
                  <Badge color={C.purple}>Choco {v.fanchoco}</Badge>
                  <Badge color={C.gold}>Vanille {v.fanvanille}</Badge>
                </div>
              </div>
            );
          })}
        </>)}

        {/* ══ TODAY ═════════════════════════════════════════ */}
        {tab==="today" && (<>
          <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
            <KpiCard label="Declarations Today" value={today.nb_declarations??0}   sub="WhatsApp responses"  accent={C.primary} icon="💬"/>
            <KpiCard label="Active Vendors"      value={today.vendors_actifs??0}    sub="Reported today"     accent={C.green}   icon="👤"/>
            <KpiCard label="Sales Today"         value={`${fmt(today.ventes_total??0)} F`} sub="CFA"         accent={C.greenL}  icon="💰"/>
            <KpiCard label="Total Units"         value={(today.fanxtra_total??0)+(today.fanchoco_total??0)+(today.fanvan_total??0)} sub="All SKUs" accent={C.purple} icon="🍦"/>
          </div>

          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
            <Heading>⚡ Today's SKU</Heading>
            {[
              {label:"FanXtra",   val:today.fanxtra_total??0,  color:C.primary},
              {label:"FanChoco",  val:today.fanchoco_total??0, color:C.purple},
              {label:"FanVanille",val:today.fanvan_total??0,   color:C.gold},
            ].map(({label,val,color}) => {
              const tot=(today.fanxtra_total??0)+(today.fanchoco_total??0)+(today.fanvan_total??0);
              return (
                <div key={label} style={{marginBottom:12}}>
                  <div style={{display:"flex",justifyContent:"space-between",
                    fontSize:12,fontWeight:700,color}}>
                    <span>{label}</span><span>{val} units · {pct(val,tot||1)}%</span>
                  </div>
                  <Bar2 value={val} max={tot||1} color={color}/>
                </div>
              );
            })}
          </div>

          {/* Live feed */}
          {(today.last_declarations??[]).length > 0 && (
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
              <Heading>🔴 Live Feed — Last Declarations</Heading>
              {today.last_declarations.map((d,i) => (
                <div key={i} style={{display:"flex",alignItems:"center",gap:10,
                  padding:"8px 0",borderBottom:i<today.last_declarations.length-1?`1px solid ${C.border}`:"none"}}>
                  <div style={{background:C.primary,color:"#fff",borderRadius:6,
                    padding:"3px 8px",fontSize:10,fontWeight:700,flexShrink:0}}>{d.heure}</div>
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700,fontSize:12}}>{d.nom} <span style={{color:C.muted,fontWeight:400}}>· {d.depot}</span></div>
                    <div style={{fontSize:11,color:C.muted}}>{d.statut} · {fmt(d.ventes)} CFA · {d.xtra+d.choco+d.van} units</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Equipment */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
            <Heading>⚙️ Equipment Downtime</Heading>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
              {[["MONTHS",0],["WEEKS",0],["DAYS",0],["HOURS",0]].map(([l,v]) => (
                <div key={l} style={{textAlign:"center",background:"#fff8f5",borderRadius:8,padding:"10px 4px"}}>
                  <div style={{fontSize:22,fontWeight:900,color:v>0?C.red:C.green}}>{v}</div>
                  <div style={{fontSize:9,color:C.muted,fontWeight:700}}>{l}</div>
                </div>
              ))}
            </div>
          </div>
        </>)}

        {/* ══ PERFORMANCE ═══════════════════════════════════ */}
        {tab==="performance" && (<>
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,
            padding:"20px 16px",textAlign:"center"}}>
            <Heading>📊 QPVD Performance</Heading>
            <div style={{fontSize:64,fontWeight:900,lineHeight:1,
              color:avgQPVD>=TARGET?C.green:C.primary}}>{avgQPVD}</div>
            <div style={{color:C.muted,fontSize:13,margin:"6px 0 2px"}}>units / day (average)</div>
            <div style={{color:C.muted,fontSize:11}}>Target: {TARGET} units/day</div>
            <div style={{margin:"14px auto",maxWidth:260}}>
              <Bar2 value={avgQPVD} max={TARGET*1.5} color={avgQPVD>=TARGET?C.green:C.primary}/>
            </div>
            <div style={{display:"inline-flex",alignItems:"center",gap:8,
              background:avgQPVD>=TARGET?"#f0fdf4":"#fff8f5",
              border:`1px solid ${avgQPVD>=TARGET?"#bbf7d0":"#ffd5bb"}`,
              borderRadius:99,padding:"8px 18px"}}>
              <span style={{fontSize:18}}>{avgQPVD>=TARGET?"✅":"⚠️"}</span>
              <span style={{fontWeight:700,fontSize:13,color:avgQPVD>=TARGET?C.green:C.primary}}>
                {pct(avgQPVD,TARGET)}% of target reached
              </span>
            </div>
          </div>

          {/* Depot performance */}
          <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
            <Heading>🏪 Performance by Depot</Heading>
            {Object.entries(
              vendors.reduce((acc,v) => {
                if (!acc[v.depot]) acc[v.depot]={count:0,ventes:0,fx:0,fc:0,fv:0,jours:0};
                acc[v.depot].count++;
                acc[v.depot].ventes+=v.ventes; acc[v.depot].fx+=v.fanxtra;
                acc[v.depot].fc+=v.fanchoco;   acc[v.depot].fv+=v.fanvanille;
                acc[v.depot].jours+=v.jours;
                return acc;
              },{})).map(([depot,d],i) => {
              const avgJ2=Math.round(d.jours/d.count);
              return (
                <div key={i} style={{border:`1px solid ${C.border}`,borderRadius:10,
                  padding:"12px",marginBottom:10}}>
                  <div style={{display:"flex",justifyContent:"space-between",
                    alignItems:"center",marginBottom:8}}>
                    <div>
                      <div style={{fontWeight:700,fontSize:13}}>{depot}</div>
                      <div style={{fontSize:11,color:C.muted}}>{d.count} vendor{d.count>1?"s":""}</div>
                    </div>
                    <Badge color={d.ventes>70000?C.green:C.gold}>
                      {d.ventes>70000?"✅ On track":"⚠️ Monitor"}
                    </Badge>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:6}}>
                    {[
                      {l:"Sales",  v:`${fmt(d.ventes)} F`},
                      {l:"Xtra",   v:d.fx},{l:"Choco",v:d.fc},
                      {l:"Vanille",v:d.fv},
                      {l:"Days",   v:<Badge color={avgJ2>=27?C.green:C.gold}>{avgJ2}d</Badge>},
                      {l:"Units",  v:d.fx+d.fc+d.fv},
                    ].map(({l,v}) => (
                      <div key={l} style={{background:"#fff8f5",borderRadius:8,padding:"6px",textAlign:"center"}}>
                        <div style={{fontSize:9,color:C.muted,fontWeight:700,textTransform:"uppercase"}}>{l}</div>
                        <div style={{fontSize:13,fontWeight:700,marginTop:2}}>{v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Problems this month */}
          {problems.length > 0 && (
            <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px 12px"}}>
              <Heading>🚨 Issues This Month</Heading>
              {problems.map((p,i) => (
                <div key={i} style={{display:"flex",justifyContent:"space-between",
                  alignItems:"center",padding:"8px 0",
                  borderBottom:i<problems.length-1?`1px solid ${C.border}`:"none"}}>
                  <span style={{fontSize:12}}>{p.categorie}</span>
                  <Badge color={p.count>3?C.red:C.gold}>{p.count} reports</Badge>
                </div>
              ))}
            </div>
          )}
        </>)}

      </div>

      {/* ── FOOTER ─────────────────────────────────────────── */}
      <div style={{textAlign:"center",padding:"14px 16px 28px",
        color:C.muted,fontSize:10,borderTop:`1px solid ${C.border}`}}>
        FANMILK CÔTE D'IVOIRE · Vendor Scorecard · WhatsApp Bot → Google Sheets → Live Dashboard
      </div>

      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: ${C.bg}; }
        ::-webkit-scrollbar { height: 4px; width: 4px; }
        ::-webkit-scrollbar-thumb { background: #ffcc99; border-radius: 99px; }
      `}</style>
    </div>
  );
}
