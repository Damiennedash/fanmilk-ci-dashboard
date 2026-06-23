// ============================================================
//  FANMILK CÔTE D'IVOIRE — Apps Script Web App (API only)
//  Expose les données Google Sheets en JSON
//  pour le dashboard React sur Vercel
// ============================================================

var SHEET_ID       = "1dUMWHYe3ApBtceZZ4oqjgYDk88gKGYLwN5jkW_6-r1s";
var SHEET_VENDORS  = "Vendors";
var SHEET_REPONSES = "Reponses Vendors";

// Colonnes Vendors
var V_PHONE=0, V_NOM=1, V_DEPOT=2, V_LAST_DEC=3;
var V_VENTES=4, V_FANXTRA=5, V_FANCHOCO=6, V_FANVAN=7, V_PIECES=8, V_DATE_V=9;

// Colonnes Reponses Vendors
var R_DATE=0, R_HEURE=1, R_PERIODE=2, R_PHONE=3, R_NOM=4, R_DEPOT=5;
var R_STATUT=6, R_VENTES=7, R_XTRA=8, R_CHOCO=9, R_VAN=10;
var R_LIEU=11, R_CAT=12, R_PRIME=13, R_COMM=14;

function doGet(e) {
  try {
    return ContentService
      .createTextOutput(JSON.stringify(buildData()))
      .setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService
      .createTextOutput(JSON.stringify({error: err.message}))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function buildData() {
  var ss          = SpreadsheetApp.openById(SHEET_ID);
  var vendorRows  = readSheet(ss, SHEET_VENDORS);
  var repRows     = readSheet(ss, SHEET_REPONSES);
  var today       = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy");
  return {
    updated_at         : new Date().toISOString(),
    today_date         : today,
    vendors            : buildVendors(vendorRows),
    weekly             : buildWeekly(repRows),
    today              : buildToday(repRows, today),
    depots             : buildDepots(vendorRows),
    problems           : buildProblems(repRows, today),
    prime              : buildPrime(repRows),
    hotspots           : buildHotspots(repRows),
    morning_vs_evening : buildMorningEvening(repRows),
  };
}

function readSheet(ss, name) {
  var s = ss.getSheetByName(name);
  if (!s) return [];
  var v = s.getDataRange().getValues();
  return v.length>1 ? v.slice(1).filter(function(r){return String(r[0]||"").trim();}) : [];
}

function buildVendors(rows) {
  return rows.map(function(r) {
    var fx=parseInt(r[V_FANXTRA])||0, fc=parseInt(r[V_FANCHOCO])||0, fv=parseInt(r[V_FANVAN])||0;
    return {
      phone:String(r[V_PHONE]||"").trim(), nom:String(r[V_NOM]||"").trim(),
      depot:String(r[V_DEPOT]||"").trim(), last_decl:String(r[V_LAST_DEC]||"").trim(),
      ventes:parseInt(r[V_VENTES])||0, fanxtra:fx, fanchoco:fc, fanvanille:fv,
      pieces:parseInt(r[V_PIECES])||(fx+fc+fv), jours:26, prev_ventes:0,
      last_date:String(r[V_DATE_V]||"").trim(),
    };
  }).filter(function(v){return v.nom;});
}

function buildWeekly(rows) {
  var bySem={};
  rows.forEach(function(r) {
    var ds=String(r[R_DATE]||"").trim(); if(!ds) return;
    var p=ds.split("/"); if(p.length<3) return;
    var d=new Date(parseInt(p[2]),parseInt(p[1])-1,parseInt(p[0]));
    var key=getWeekKey(d);
    if(!bySem[key]) bySem[key]={pieces:0,days:{},key:key};
    bySem[key].pieces+=(parseInt(r[R_XTRA])||0)+(parseInt(r[R_CHOCO])||0)+(parseInt(r[R_VAN])||0);
    bySem[key].days[String(r[R_PHONE]||"")+"_"+ds]=true;
  });
  var keys=Object.keys(bySem).sort().slice(-7);
  return keys.map(function(k,i){
    var s=bySem[k], n=Object.keys(s.days).length;
    return {sem:"W"+(i+1), qpvd:n>0?Math.round(s.pieces/n):0, target:132};
  });
}

function getWeekKey(d) {
  var j=new Date(d.getFullYear(),0,1);
  var w=Math.ceil(((d-j)/86400000+j.getDay()+1)/7);
  return d.getFullYear()+"-W"+(w<10?"0"+w:w);
}

function buildToday(rows, today) {
  var tr=rows.filter(function(r){return String(r[R_DATE]||"").trim()===today;});
  var ph={},v=0,x=0,c=0,vn=0;
  tr.forEach(function(r){
    var p=String(r[R_PHONE]||"").trim(); if(p) ph[p]=true;
    v+=parseInt(r[R_VENTES])||0; x+=parseInt(r[R_XTRA])||0;
    c+=parseInt(r[R_CHOCO])||0;  vn+=parseInt(r[R_VAN])||0;
  });
  return {
    nb_declarations:tr.length, vendors_actifs:Object.keys(ph).length,
    ventes_total:v, fanxtra_total:x, fanchoco_total:c, fanvan_total:vn,
    last_declarations: tr.slice(-10).reverse().map(function(r){return {
      heure:String(r[R_HEURE]||""), nom:String(r[R_NOM]||""),
      depot:String(r[R_DEPOT]||""), statut:String(r[R_STATUT]||""),
      ventes:parseInt(r[R_VENTES])||0, xtra:parseInt(r[R_XTRA])||0,
      choco:parseInt(r[R_CHOCO])||0,   van:parseInt(r[R_VAN])||0,
    };}),
  };
}

function buildDepots(rows) {
  var m={};
  rows.forEach(function(r){
    var d=String(r[V_DEPOT]||"").trim(); if(!d) return;
    if(!m[d]) m[d]={nom:d,count:0,ventes:0,fanxtra:0,fanchoco:0,fanvan:0};
    m[d].count++; m[d].ventes+=parseInt(r[V_VENTES])||0;
    m[d].fanxtra+=parseInt(r[V_FANXTRA])||0; m[d].fanchoco+=parseInt(r[V_FANCHOCO])||0;
    m[d].fanvan+=parseInt(r[V_FANVAN])||0;
  });
  return Object.values(m).sort(function(a,b){return b.ventes-a.ventes;});
}

function buildProblems(rows, today) {
  var p=today.split("/"), mois=parseInt(p[1]), annee=parseInt(p[2]), m={};
  rows.forEach(function(r){
    var cat=String(r[R_CAT]||"").trim();
    if(!cat||cat==="-"||cat==="Aucun probleme") return;
    var dp=String(r[R_DATE]||"").split("/");
    if(parseInt(dp[1])!==mois||parseInt(dp[2])!==annee) return;
    m[cat]=(m[cat]||0)+1;
  });
  return Object.entries(m).map(function(e){return{categorie:e[0],count:e[1]};})
    .sort(function(a,b){return b.count-a.count;});
}

function buildPrime(rows) {
  var m={};
  rows.forEach(function(r){
    var pr=String(r[R_PRIME]||"").trim(); if(!pr||pr==="-") return;
    m[pr]=(m[pr]||0)+1;
  });
  return Object.entries(m).map(function(e){return{pilier:e[0],count:e[1]};})
    .sort(function(a,b){return b.count-a.count;});
}

function buildHotspots(rows) {
  var m={};
  rows.forEach(function(r){
    var lx=String(r[R_LIEU]||"").trim(); if(!lx||lx==="-") return;
    lx.split(",").forEach(function(l){l=l.trim(); if(l) m[l]=(m[l]||0)+1;});
  });
  return Object.entries(m).map(function(e){return{lieu:e[0],count:e[1]};})
    .sort(function(a,b){return b.count-a.count;}).slice(0,10);
}

function buildMorningEvening(rows) {
  var mt={declarations:0,ventes:0}, so={declarations:0,ventes:0};
  rows.forEach(function(r){
    var per=String(r[R_PERIODE]||"").trim(), ca=parseInt(r[R_VENTES])||0;
    if(per==="Matin"){mt.declarations++;mt.ventes+=ca;}
    else{so.declarations++;so.ventes+=ca;}
  });
  return {
    morning:{declarations:mt.declarations,ventes:mt.ventes,avg:mt.declarations>0?Math.round(mt.ventes/mt.declarations):0},
    evening:{declarations:so.declarations,ventes:so.ventes,avg:so.declarations>0?Math.round(so.ventes/so.declarations):0},
  };
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("FanMilk CI Dashboard")
    .addItem("🔗 Test API JSON", "testerAPI")
    .addItem("🔄 Sync Vendors", "reconcilierVendors")
    .addItem("⏰ Install daily trigger", "installerDeclencheur")
    .addToUi();
}

function testerAPI() {
  var d=buildData();
  SpreadsheetApp.getUi().alert(
    "✅ API OK\nVendors: "+d.vendors.length+
    "\nDeclarations today: "+d.today.nb_declarations+
    "\nSales today: "+d.today.ventes_total+" CFA"
  );
}

function reconcilierVendors() {
  var ss=SpreadsheetApp.openById(SHEET_ID);
  var sv=ss.getSheetByName(SHEET_VENDORS), sr=ss.getSheetByName(SHEET_REPONSES);
  if(!sv||!sr){SpreadsheetApp.getUi().alert("Sheet not found!");return;}
  var rv=sv.getDataRange().getValues(), ph={};
  for(var i=1;i<rv.length;i++){var p=String(rv[i][V_PHONE]||"").trim();if(p)ph[p]=i+1;}
  var rr=sr.getDataRange().getValues(), last={};
  for(var j=1;j<rr.length;j++){
    var r=rr[j], p2=String(r[R_PHONE]||"").trim(); if(!p2) continue;
    last[p2]={nom:String(r[R_NOM]||"").trim(),depot:String(r[R_DEPOT]||"").trim(),
      date:String(r[R_DATE]||"").trim(),ventes:parseInt(r[R_VENTES])||0,
      fx:parseInt(r[R_XTRA])||0,fc:parseInt(r[R_CHOCO])||0,fv:parseInt(r[R_VAN])||0};
  }
  var now=Utilities.formatDate(new Date(),Session.getScriptTimeZone(),"dd/MM/yyyy HH:mm"),a=0,m=0;
  Object.keys(last).forEach(function(p){
    var info=last[p]; if(!info.nom||!info.depot) return;
    var pc=info.fx+info.fc+info.fv;
    if(!ph[p]){sv.appendRow([p,info.nom,info.depot,now,info.ventes,info.fx,info.fc,info.fv,pc,info.date]);a++;}
    else if(info.ventes>0||pc>0){sv.getRange(ph[p],V_LAST_DEC+1,1,7).setValues([[now,info.ventes,info.fx,info.fc,info.fv,pc,info.date]]);m++;}
  });
  SpreadsheetApp.getUi().alert("✅ Done! "+a+" added, "+m+" updated");
}

function installerDeclencheur() {
  ScriptApp.getProjectTriggers().forEach(function(t){
    if(t.getHandlerFunction()==="reconcilierVendors") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("reconcilierVendors").timeBased().everyDays(1).atHour(7).create();
  SpreadsheetApp.getUi().alert("✅ Daily trigger installed at 7am");
}
