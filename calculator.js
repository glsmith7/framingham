"use strict";
const byId = id => document.getElementById(id);
const copyModes = {"copy-all": "all", "copy-text": "text", "copy-short": "short", "download-word": "word"};
let copyHighlightTimer;

function clearCopyHighlight() {
  clearTimeout(copyHighlightTimer);
  for (const id of Object.keys(copyModes)) byId(id).classList.remove("copied");
}



function copyResult(mode, button) {
  clearCopyHighlight();
  const rich = document.createElement("div");
  rich.style.cssText = "font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#16303a";
  const plain = [];
  const rows = [];
  let richTarget = rich;
  let panel = "";

  function styledText(content, size, color, bold = false) {
    const text = document.createElement(bold ? "strong" : "span");
    text.setAttribute("style", "font-family:Calibri,Arial,sans-serif;font-size:" + size +
      "pt;color:" + color + (bold ? ";font-weight:bold" : ""));
    text.textContent = content;
    return text;
  }

  function copyParagraph(after) {
    const p = document.createElement("p");
    p.setAttribute("style", "margin-top:0pt;margin-right:0pt;margin-bottom:" + after +
      "pt;margin-left:0pt;mso-margin-top-alt:0pt;mso-margin-bottom-alt:" + after +
      "pt;line-height:normal");
    return p;
  }

  function paragraph(id, size, color, after, bold = false) {
    const content = byId(id).textContent;
    const p = copyParagraph(after);
    p.append(styledText(content, size, color, bold));
    richTarget.append(p);
    plain.push(content);
    rows.push({text:content, size, color, after, bold, panel});
  }

  paragraph("risk-label", 10, "#425861", 2);
  paragraph("risk", 19, "#075e59", 8, true);
  paragraph("category", 11, "#16303a", 8, true);
  paragraph("nnt-label", 11, "#16303a", 4, true);
  copyList("nnt-items");
  paragraph("coronary", 11, "#16303a", 8);

  function copyList(id) {
    const list = document.createElement("ul");
    list.setAttribute("style", "margin:0pt 0pt 8pt 18pt;list-style-type:disc");
    for (const original of byId(id).children) {
      const item = document.createElement("li");
      const p = copyParagraph(2);
      p.append(styledText(original.firstChild.textContent, 11, "#16303a"));
      const source = original.querySelector("a");
      if (source && mode !== "text") {
        const link = source.cloneNode(true);
        link.setAttribute("style", "font-size:8pt;color:#075e59");
        p.append(" ", link);
      }
      item.append(p);
      list.append(item);
      rows.push({text:original.firstChild.textContent, size:11, color:"#16303a", after:2, bullet:true, source:source?.href, panel});
      plain.push("• " + original.firstChild.textContent + (source ? " (see source: " + source.href + ")" : ""));
    }
    richTarget.append(list);
  }

  if (mode !== "short") {
    paragraph("details-label", 11, "#16303a", 4, true);
    copyList("details");
    plain.push("");
    panel = getComputedStyle(byId("guidelines")).backgroundColor;
    const table = document.createElement("table");
    table.setAttribute("width", "100%");
    table.setAttribute("cellpadding", "8");
    richTarget = table.insertRow().insertCell();
    const rgb = panel.match(/\d+/g);
    if (rgb?.length === 3) richTarget.setAttribute("bgcolor", "#" + rgb.map(channel => Number(channel).toString(16).padStart(2,"0")).join(""));
    richTarget.style.backgroundColor = panel;
    rich.append(table);
    paragraph("guidelines-label", 13, "#16303a", 4, true);
    copyList("guidance");
  }

  if (mode === "word") {
    saveWordReport(rows, "framingham-calculator-results.rtf");
    byId("copy-status").textContent = "Word file downloaded.";
    return;
  }

  const text = plain.join("\r\n");
  let copied = false;
  function handleCopy(event) {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/plain", text);
    if (mode !== "text") event.clipboardData.setData("text/html", rich.outerHTML);
    event.preventDefault();
    copied = true;
  }

  document.addEventListener("copy", handleCopy);
  try {
    document.execCommand("copy");
  } catch {
    // Clipboard access may be blocked by the browser.
  } finally {
    document.removeEventListener("copy", handleCopy);
  }
  if (copied) {
    button.classList.add("copied");
    copyHighlightTimer = setTimeout(clearCopyHighlight, 1200);
  }
  byId("copy-status").textContent = copied
    ? "Copied."
    : "Copy was blocked. Click in the results and use Ctrl+A, then Ctrl+C.";
}

for (const [id, mode] of Object.entries(copyModes)) {
  const button = byId(id);
  button.addEventListener("click", () => copyResult(mode, button));
}


const general = {
  men: {
    age:[0,2,5,6,8,10,11,12,14,15], total:[0,1,2,3,4],
    untreated:[-2,0,1,2,2,3], treated:[0,2,3,4,4,5], smoker:4, diabetes:3,
    first:-2, risk:[1.1,1.4,1.6,1.9,2.3,2.8,3.3,3.9,4.7,5.6,6.7,7.9,9.4,11.2,13.2,15.6,18.4,21.6,25.3,29.4]
  },
  women: {
    age:[0,2,4,5,7,8,9,10,11,12], total:[0,1,3,4,5],
    untreated:[-3,0,1,2,4,5], treated:[-1,2,3,5,6,7], smoker:3, diabetes:4,
    first:-1, risk:[1,1.2,1.5,1.7,2,2.4,2.8,3.3,3.9,4.5,5.3,6.3,7.3,8.6,10,11.7,13.7,15.9,18.5,21.5,24.8,28.5]
  }
};

const coronary = {
  men: {
    age:[-9,-4,0,3,6,8,10,11,12,13], smoker:[8,5,3,1,1],
    total:[[0,0,0,0,0],[4,3,2,1,0],[7,5,3,1,0],[9,6,4,2,1],[11,8,5,3,1]],
    untreated:[0,0,1,1,2], treated:[0,1,2,2,3],
    first:0, risk:[1,1,1,1,1,2,2,3,4,5,6,8,10,12,16,20,25]
  },
  women: {
    age:[-7,-3,0,3,6,8,10,12,14,16], smoker:[9,7,4,2,1],
    total:[[0,0,0,0,0],[4,3,2,1,1],[8,6,4,2,1],[11,8,5,3,2],[13,10,7,4,2]],
    untreated:[0,1,2,3,4], treated:[0,3,4,5,6],
    first:9, risk:[1,1,1,1,2,2,3,4,5,6,8,11,14,17,22,27]
  }
};

function bin(value, thresholds) {
  return thresholds.filter(threshold => value >= threshold).length;
}

function lookup(points, model, topRelation) {
  const index = points - model.first;
  if (index < 0) return {value:1, relation:"<"};
  if (index >= model.risk.length) return {value:30, relation:topRelation};
  return {value:model.risk[index], relation:""};
}

function generalRisk(p) {
  const m = general[p.sex];
  const age = m.age[Math.floor((p.age - 30) / 5)];
  const tc = m.total[bin(p.total, [4.1,5.2,6.2,7.21])];
  const hdl = [2,1,0,-1,-2][bin(p.hdl, [0.9,1.2,1.3,1.61])];
  const bp = m[p.treated ? "treated" : "untreated"][bin(p.sbp,[120,130,140,150,160])];
  const smoking = p.smoking ? m.smoker : 0;
  const diabetes = p.diabetes ? m.diabetes : 0;
  const points = age + tc + hdl + bp + smoking + diabetes;
  const raw = lookup(points,m,">");
  const familyHistoryEligible = p.age <= 59 && !p.diabetes && p.history === "yes";
  // The highest worksheet row is a range, not a numeric estimate to double.
  const modified = familyHistoryEligible && raw.relation !== ">";
  const risk = modified ? {...raw, value:raw.value * 2} : raw;
  return {points, raw, risk, modified, familyHistoryEligible, breakdown:[age,tc,hdl,bp,smoking,diabetes]};
}

function coronaryRisk(p) {
  const m = coronary[p.sex];
  const ageBand = bin(p.age,[40,50,60,70]);
  const age = m.age[Math.floor((p.age - 30) / 5)];
  const tc = m.total[bin(p.total * 38.67,[160,200,240,280])][ageBand];
  const hdl = [2,1,0,-1][bin(p.hdl * 38.67,[40,50,60])];
  const bp = m[p.treated ? "treated" : "untreated"][bin(p.sbp,[120,130,140,160])];
  const points = age + tc + hdl + bp + (p.smoking ? m.smoker[ageBand] : 0);
  return {points,risk:lookup(points,m,"≥")};
}

function riskText(risk) {
  return risk.relation + Number(risk.value.toFixed(1)) + "%";
}


const sources = {
  frs:"https://ccs.ca/wp-content/uploads/2024/04/FRS_eng_2024_FNL2-1.pdf",
  coronary:"https://www.framinghamheartstudy.org/fhs-for-researchers/fhs-risk-functions/hard-coronary-heart-disease-10-year-risk/",
  primary:"https://ccs.ca/wp-content/uploads/2026/10/CCS-Primary-Prevention-Clinical-Tool_Oct-2026.pdf#page=2",
  lipid:"https://ccs.ca/guideline/2021-lipids/",
  secondary:"https://ccs.ca/guideline/2021-lipids/chapter-5-pico-questions-evidence-review-and-new-recommendations/",
  triglycerides:"https://ccs.ca/wp-content/uploads/2021/10/CCS-Dyslipidemia-At-A-Glance-.pdf",
  modeled:"https://www.cfp.ca/content/cfp/69/10/675.full.pdf#page=6",
  pooled:"https://jamanetwork.com/journals/jama/fullarticle/2795522",
  fourS:"https://pubmed.ncbi.nlm.nih.gov/7968073/",
  cards:"https://pubmed.ncbi.nlm.nih.gov/15325833/",
  sharp:"https://pmc.ncbi.nlm.nih.gov/articles/PMC3145073/"
};

function setItems(id, entries) {
  byId(id).replaceChildren(...entries.map(([text, source]) => {
    const item = document.createElement("li");
    item.textContent = text;
    if (source) {
      const link = document.createElement("a");
      link.className = "source";
      link.href = source;
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = "see source";
      item.append(" ", link);
    }
    return item;
  }));
}

function renderNnt({disease, band, maxStatin, fh, aaa, ckd, diabetesTrial}) {
  const coronaryTrial = disease === "coronary" && !maxStatin;
  const entries = [
    ["CV or coronary death · N/A"],
    ["Myocardial infarction · N/A"],
    coronaryTrial
      ? ["All-cause mortality · 31 over 5.4 years in historical 4S (simvastatin vs placebo).", sources.fourS]
      : ["All-cause mortality · N/A"]
  ];
  if (band !== null && !maxStatin && !fh && !aaa && !ckd && !diabetesTrial) {
    const [nnt, intensity] = [[160,"moderate"],[54,"moderate"],[27,"moderate"],[15,"high"]][band];
    entries.push(["Composite CVD events · about " + nnt + " over 10 years. Illustrative model for " +
      intensity + "-intensity statin vs no statin in this Framingham band.", sources.modeled]);
    entries.push(["Pooled primary-prevention trials, across risk groups · NNT 118 for MI over 2–6 years and 286 for all-cause mortality over 1–6 years.", sources.pooled]);
  }
  if (!disease && !maxStatin && ckd) entries.push(["SHARP trial composite · NNT 48 over 4.9 years for major atherosclerotic events with simvastatin plus ezetimibe vs placebo in mixed CKD cohorts.", sources.sharp]);
  if (!disease && !maxStatin && diabetesTrial) entries.push(["CARDS trial composite · NNT 28 over 4 years for major cardiovascular events with atorvastatin 10 mg vs placebo in type 2 diabetes with risk factors. Confirm clinical comparability.", sources.cards]);
  if (coronaryTrial) entries.push(["Major coronary events · 12 over 5.4 years in historical 4S (simvastatin vs placebo).", sources.fourS]);
  setItems("nnt-items", entries);
}

function renderGuidance(p, c) {
  const {disease, band, nonHdl, fh, aaa, ckd, dmcomp, modifier, maxStatin, tg} = c;
  const severe = p.ldl >= 5 || nonHdl >= 5.8 || p.apob >= 1.45;
  const elevated = p.ldl >= 3.5 || nonHdl >= 4.2 || p.apob >= 1.05;
  const diabetesIndication = p.diabetes && (p.age >= 40 || dmcomp);
  const ageRisk = p.age >= (p.sex === "men" ? 50 : 60) &&
    (p.smoking || p.treated || c.hypertension || p.hdl < (p.sex === "men" ? 1.0 : 1.3) ||
     c.impairedGlucose || c.highWaist);
  const elevatedLpa = c.lpa >= (c.lpaUnit === "mg/dL" ? 50 : 100);
  const knownModifier = modifier || p.history === "yes" || elevatedLpa || c.cac > 0 || c.hscrp >= 2;
  const onStatin = maxStatin || c.onStatin;
  const intermediate = band === 2 && (elevated || knownModifier || ageRisk);
  const lowWithElevatedLipids = band === 1 && elevated;
  const statinIndicated = severe || fh || aaa || ckd || diabetesIndication;
  const thresholdReached = p.ldl >= 2 || nonHdl > 2.6 || p.apob >= .8;
  const entries = [];
  if (c.pregnancy) {
    entries.push(["Consider specialist input before applying lipid-lowering recommendations during pregnancy, while breastfeeding, or when planning pregnancy.", sources.primary]);
  } else if (disease) {
    entries.push(["Established ASCVD · use a high-intensity statin or the maximally tolerated dose.", sources.secondary]);
    if (maxStatin && (p.ldl >= 1.8 || nonHdl >= 2.4 || p.apob >= 0.70)) {
      entries.push(["The entered lipids meet a secondary-prevention intensification threshold. Add ezetimibe and/or a PCSK9 inhibitor according to recurrent-event risk.", sources.secondary]);
    } else {
      entries.push(["On a maximally tolerated statin, consider intensification at LDL-C ≥1.8 mmol/L, non-HDL-C ≥2.4 mmol/L or ApoB ≥0.70 g/L.", sources.secondary]);
    }
  } else {
    if (fh || aaa) entries.push([(fh && aaa ? "Familial hypercholesterolemia and qualifying AAA" : fh ? "Familial hypercholesterolemia" : "Qualifying AAA") + " · statin indicated independently of the FRS.", sources.lipid]);
    if (severe) entries.push(["Lipid level reaches the CCS statin-indicated threshold (LDL-C ≥5.0 mmol/L, non-HDL-C ≥5.8 mmol/L or ApoB ≥1.45 g/L). Assess for familial hypercholesterolemia if untreated.", sources.primary]);
    if (ckd) entries.push(["CCS-qualifying non-dialysis CKD · statin indicated independently of the FRS.", sources.primary]);
    if (diabetesIndication) entries.push(["Diabetes meets a CCS statin-indicated criterion.", sources.primary]);
    if (!statinIndicated) {
      if (p.age < 40) entries.push(["Routine CCS risk-based treatment assessment starts at age 40. Review statin-indicated conditions and individual modifiers.", sources.primary]);
      else if (band === 3) entries.push(["High FRS · CCS recommends a statin.", sources.primary]);
      else if (intermediate) entries.push(["Intermediate FRS with qualifying lipid levels or risk modifiers · CCS recommends a statin.", sources.primary]);
      else if (band === 2) entries.push(["Intermediate FRS · check LDL-C ≥3.5 mmol/L, non-HDL-C ≥4.2 mmol/L, ApoB ≥1.05 g/L, and other qualifying risk factors or modifiers before deciding on a statin.", sources.primary]);
      else if (lowWithElevatedLipids) entries.push(["FRS 5% to <10% with qualifying lipid levels · CCS recommends offering a statin through shared decision-making, especially with additional risk modifiers.", sources.primary]);
      else if (band !== null) entries.push(["Low FRS · focus on health behaviours and assess for additional risk modifiers or statin-indicated conditions.", sources.primary]);
      else entries.push(["Review prevention options individually outside the calculator’s CCS age range.", sources.primary]);
    }
    if (maxStatin && fh && (p.ldl >= 2.5 || nonHdl >= 3.2 || p.apob >= .85)) {
      entries.push(["On maximally tolerated statin therapy, the entered values meet an FH-specific threshold for treatment intensification. Review the CCS FH pathway.", sources.triglycerides]);
    }
    if (maxStatin && !fh && thresholdReached) {
      entries.push(["On a maximally tolerated statin, the entered lipids meet a primary-prevention add-on threshold. Discuss ezetimibe first or a bile acid sequestrant as an alternative.", sources.primary]);
      entries.push(["Consider specialist input if lipid lowering remains inadequate or statin intolerance limits treatment.", sources.primary]);
    }
    if (!onStatin && !statinIndicated && p.age >= 40 && p.age <= 75 &&
        band !== 3 && !intermediate && !lowWithElevatedLipids) {
      entries.push(["If a statin is not indicated after reviewing the remaining risk factors, reassess every five years through age 75.", sources.primary]);
    }
    if (onStatin && !fh && tg > 1.5 && p.ldl < 2) {
      entries.push(["Consider specialist input if triglycerides remain elevated despite reaching the LDL-C threshold.", sources.primary]);
    }
    if (c.statinConcern) entries.push(["Consider specialist input for reluctance to start or continue indicated statin therapy, or for intolerance that prevents adequate lipid lowering.", sources.primary]);
  }
  if (tg >= 10) entries.push(["Triglycerides ≥10 mmol/L · assess secondary causes and address pancreatitis risk." + (c.pregnancy ? "" : " Consider a fibrate."), sources.triglycerides]);
  else if (!c.pregnancy && maxStatin && tg >= 1.5 && tg <= 5.6 && (disease || (p.diabetes && p.age >= 50))) {
    entries.push(["Assess eligibility for prescription icosapent ethyl with triglycerides 1.5–5.6 mmol/L on statin therapy. For primary prevention, confirm medication-treated diabetes and an additional qualifying risk factor.", sources.secondary]);
  }
  if (tg > 1.5) entries.push(["With triglycerides >1.5 mmol/L, prefer non-HDL-C or ApoB for assessing atherogenic burden.", sources.primary]);
  if (onStatin) entries.push(["Repeat the lipid profile to assess response to statin treatment.", sources.primary]);
  entries.push(["Discuss heart-healthy eating, physical activity and smoking cessation as applicable.", sources.primary]);
  if (!Number.isFinite(c.lpa)) entries.push(["Measure Lp(a) once in adulthood if it has not been checked.", sources.primary.replace("#page=2", "#page=1")]);
  setItems("guidance", entries);
  const colours = ["#FFD6D6","#FFDBD0","#FFD1A3","#FFE8B8"];
  byId("guidelines").style.backgroundColor = tg >= 10 ? "#DDE1E3"
    : disease ? "#DFD8FA" : fh || aaa ? "#D3DBFA" : ckd ? "#AFE7D9"
    : diabetesIndication ? "#CDEED0" : severe ? "#C9DFF9"
    : band === null ? "#DDE1E3" : colours[band];
}

function renderDetails(p, cvd, chd, nonHdl) {
  const amount = (value, unit) => Number.isFinite(value) ? value.toFixed(2) + " " + unit : "not entered";
  const mark = points => " [" + (points > 0 ? "+" : "") + points + "]";
  const points = index => cvd ? mark(cvd.breakdown[index]) : "";
  const details = [
    ["Age " + p.age + points(0) + " · " + (p.sex === "men" ? "Male" : "Female") + " model", cvd && sources.frs],
    ["Total-C " + amount(p.total,"mmol/L") + points(1) + " · HDL-C " + amount(p.hdl,"mmol/L") + points(2), cvd && sources.frs],
    ["Systolic BP " + p.sbp + " mmHg (" + (p.treated ? "treated" : "untreated") + ")" + points(3), cvd && sources.frs],
    [(p.smoking ? "Current smoker" : "No current smoking") + points(4) + " · " + (p.diabetes ? "Diabetes" : "No diabetes") + points(5), cvd && sources.frs],
    ["Non-HDL-C " + amount(nonHdl,"mmol/L") + " · LDL-C " + amount(p.ldl,"mmol/L") + " · ApoB " + amount(p.apob,"g/L")]
  ];
  if (cvd) {
    let familyHistory = "Family history adjustment not applied.";
    if (p.history === "") familyHistory = "Family history adjustment not applied · history not entered.";
    if (p.history === "yes" && p.diabetes) familyHistory = "Family history doubling does not apply in diabetes.";
    if (cvd.familyHistoryEligible) {
      familyHistory = cvd.modified
        ? "Unmodified CCS risk " + riskText(cvd.raw) + " · doubled for qualifying family history."
        : "Qualifying family history increases risk. The CCS table already reports >30% and gives no numeric estimate to double.";
    }
    details.push([familyHistory, sources.frs]);
  }
  if (chd) details.push(["ATP III coronary score · " + chd.points + " points.", sources.coronary]);
  setItems("details", details);
}

function resetResults() {
  byId("results").hidden = true;
  byId("guidelines").hidden = true;
  byId("empty").hidden = false;
  byId("error").hidden = true;
  byId("copy-status").textContent = "";
  clearCopyHighlight();
  for (const id of Object.keys(copyModes)) byId(id).disabled = true;
}

const form = byId("form");
const numeric = id => byId(id).valueAsNumber;
const flag = name => form.elements.namedItem(name).value === "yes";

function calculate() {
  resetResults();
  try {
    const disease = byId("disease").value;
    const p = {
      sex:byId("sex").value, age:numeric("age"), total:numeric("total"), hdl:numeric("hdl"),
      ldl:numeric("ldl"), apob:numeric("apob"), sbp:numeric("sbp"), treated:flag("treated"),
      smoking:flag("smoking"), diabetes:flag("diabetes"), history:byId("history").value
    };
    if (p.hdl >= p.total) throw Error("HDL-C must be lower than total cholesterol.");
    const nonHdl = Math.round((p.total - p.hdl) * 100) / 100;
    const cvd = !disease && p.age <= 75 ? generalRisk(p) : null;
    const chd = disease || p.diabetes ? null : coronaryRisk(p);
    const category = cvd ? (cvd.risk.value >= 20 ? "High" : cvd.risk.value >= 10 ? "Intermediate" : "Low") : "";
    byId("risk").textContent = cvd ? riskText(cvd.risk) : disease ? "Secondary prevention" : "Outside age range";
    byId("category").textContent = cvd
      ? category + " CCS risk category · " + cvd.points + " points"
      : disease ? "Established ASCVD" : "The CCS calculation is available for ages 30–75 in this tool.";
    byId("coronary").textContent = chd
      ? "10-year risk of heart attack or coronary death (ATP III) · " + riskText(chd.risk)
      : disease ? "ATP III coronary risk does not apply in secondary prevention." : "ATP III coronary risk is unavailable in diabetes.";
    const band = cvd ? bin(cvd.risk.value, [5,10,20]) : null;
    const context = {
      disease, band, nonHdl, fh:byId("fh").checked, aaa:byId("aaa").checked,
      ckd:byId("ckd").checked, dmcomp:byId("dmcomp").checked,
      diabetesTrial:p.diabetes && p.age >= 40 && p.age <= 75 && byId("cards").checked,
      modifier:byId("modifier").checked, maxStatin:byId("maxstatin").checked, tg:numeric("tg"),
      hypertension:byId("hypertension")?.checked,
      impairedGlucose:byId("impaired-glucose")?.checked, highWaist:byId("high-waist")?.checked,
      lpa:byId("lpa")?.valueAsNumber, lpaUnit:byId("lpa-unit")?.value,
      cac:byId("cac")?.valueAsNumber, hscrp:byId("hscrp")?.valueAsNumber,
      onStatin:byId("on-statin")?.checked, statinConcern:byId("statin-concern")?.checked,
      pregnancy:byId("pregnancy")?.checked
    };
    renderNnt(context);
    renderGuidance(p, context);
    renderDetails(p, cvd, chd, nonHdl);
    byId("guidelines").hidden = false;
    byId("empty").hidden = true;
    byId("results").hidden = false;
    for (const id of Object.keys(copyModes)) byId(id).disabled = false;
  } catch (error) {
    byId("error").textContent = error.message;
    byId("error").hidden = false;
  }
}

const diabetesFactors = [byId("cards"), byId("dmcomp")];

form.addEventListener("input", ({target}) => {
  if (diabetesFactors.includes(target)) {
    const diabetes = form.elements.namedItem("diabetes");
    if (diabetesFactors.some(factor => factor.checked)) {
      diabetes.value = "yes";
    } else {
      for (const option of diabetes) option.checked = false;
    }
  } else if (target.matches('input[name="diabetes"][value="no"]') && target.checked) {
    for (const factor of diabetesFactors) factor.checked = false;
  }
  if (form.checkValidity()) {
    form.requestSubmit();
  } else {
    resetResults();
  }
});
form.addEventListener("reset", resetResults);
form.addEventListener("submit", event => {
  event.preventDefault();
  calculate();
});
byId("results").addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
    event.preventDefault();
    const range = document.createRange();
    range.selectNodeContents(byId("results"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
});
