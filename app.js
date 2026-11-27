let protocolsData = [];
let drugsData = [];
let currentPage = 1;
const totalPages = 1550;
let currentCategory = "All";

document.addEventListener("DOMContentLoaded", async () => {
  setupTabs();
  setupCalculators();
  await loadData();
  renderCategoryChips();
  renderProtocols();
  renderEmergencyCards();
  renderDrugsList();
  updatePdfView();
});

function setupTabs() {
  const tabs = [
    { btn: "tab-btn-protocols", screen: "screen-protocols" },
    { btn: "tab-btn-calc", screen: "screen-calculators" },
    { btn: "tab-btn-emergency", screen: "screen-emergency" },
    { btn: "tab-btn-pdf", screen: "screen-pdf" }
  ];

  tabs.forEach(t => {
    document.getElementById(t.btn).addEventListener("click", () => {
      tabs.forEach(x => {
        document.getElementById(x.btn).classList.remove("active");
        document.getElementById(x.screen).classList.remove("active");
      });
      document.getElementById(t.btn).classList.add("active");
      document.getElementById(t.screen).classList.add("active");
    });
  });

  const searchInput = document.getElementById("protocol-search-input");
  const clearBtn = document.getElementById("clear-search-btn");

  searchInput.addEventListener("input", (e) => {
    const val = e.target.value.trim();
    clearBtn.style.display = val ? "block" : "none";
    renderProtocols(val);
  });

  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearBtn.style.display = "none";
    renderProtocols("");
  });

  document.getElementById("pdf-prev-btn").addEventListener("click", () => {
    if (currentPage > 1) {
      openPdfPage(currentPage - 1);
    }
  });

  document.getElementById("pdf-next-btn").addEventListener("click", () => {
    if (currentPage < totalPages) {
      openPdfPage(currentPage + 1);
    }
  });

  document.getElementById("pdf-jump-btn").addEventListener("click", () => {
    const target = prompt(`Enter PDF Page Number (1 to ${totalPages}):`, currentPage);
    if (target) {
      const p = parseInt(target, 10);
      if (!isNaN(p) && p >= 1 && p <= totalPages) {
        openPdfPage(p);
      }
    }
  });
}

async function loadData() {
  try {
    const pRes = await fetch("protocols.json");
    protocolsData = await pRes.json();
  } catch (e) {
    console.error("Failed to load protocols.json", e);
  }

  try {
    const dRes = await fetch("neonatal_drugs.json");
    drugsData = await dRes.json();
  } catch (e) {
    console.error("Failed to load neonatal_drugs.json", e);
  }
}

function renderCategoryChips() {
  const categories = ["All", "Emergency", "Cardiology", "Pulmonology", "Gastroenterology", "Renal", "Endocrinology", "Formulary"];
  const container = document.getElementById("category-chips");
  container.innerHTML = "";

  categories.forEach(cat => {
    const btn = document.createElement("button");
    btn.className = `chip-btn ${cat === currentCategory ? 'active' : ''}`;
    btn.innerText = cat;
    btn.addEventListener("click", () => {
      currentCategory = cat;
      renderCategoryChips();
      renderProtocols(document.getElementById("protocol-search-input").value.trim());
    });
    container.appendChild(btn);
  });
}

function renderProtocols(searchQuery = "") {
  const container = document.getElementById("protocols-content-list");
  container.innerHTML = "";

  if (searchQuery) {
    const matches = [];
    const q = searchQuery.toLowerCase();

    protocolsData.forEach(sec => {
      sec.topics.forEach(t => {
        const titleMatch = t.title.toLowerCase().includes(q);
        const kwMatch = t.keywords && t.keywords.some(k => k.toLowerCase().includes(q));
        if (titleMatch || kwMatch) {
          matches.push({ title: t.title, secName: sec.title, page: t.page });
        }
      });
    });

    if (matches.length === 0) {
      container.innerHTML = `<div style="padding: 20px; text-align: center; color: #64748b;">No handbook matches found for "${searchQuery}". Try searching for Acetaminophen, Asthma, Vital Signs...</div>`;
      return;
    }

    matches.forEach(m => {
      const card = document.createElement("div");
      card.className = "section-card";
      card.innerHTML = `
        <div class="sec-header">
          <div>
            <div class="sec-title">${m.title}</div>
            <div class="sec-meta">${m.secName}</div>
          </div>
          <button class="page-badge">PDF p.${m.page}</button>
        </div>
      `;
      card.querySelector(".page-badge").addEventListener("click", () => openPdfPage(m.page));
      container.appendChild(card);
    });
    return;
  }

  let list = protocolsData;
  if (currentCategory !== "All") {
    list = protocolsData.filter(s => s.category.toLowerCase().includes(currentCategory.toLowerCase()) || s.title.toLowerCase().includes(currentCategory.toLowerCase()));
  }

  list.forEach(sec => {
    const card = document.createElement("div");
    card.className = "section-card";

    let topicsHtml = "";
    sec.topics.forEach(t => {
      topicsHtml += `
        <div class="topic-item" data-page="${t.page}">
          <span class="topic-title">• ${t.title}</span>
          <span class="topic-page-link">PDF p.${t.page}</span>
        </div>
      `;
    });

    card.innerHTML = `
      <div class="sec-header">
        <div>
          <div class="sec-meta" style="color:#0284c7; font-weight:700;">${sec.code}</div>
          <div class="sec-title">${sec.title}</div>
          <div class="sec-meta">PDF Pages ${sec.pageStart} – ${sec.pageEnd} • ${sec.topics.length} Topics</div>
        </div>
        <button class="page-badge btn-read-sec">Read Section</button>
      </div>
      <div class="topic-list">
        ${topicsHtml}
      </div>
    `;

    card.querySelector(".btn-read-sec").addEventListener("click", () => openPdfPage(sec.pageStart));
    card.querySelectorAll(".topic-item").forEach(item => {
      item.addEventListener("click", () => {
        const p = parseInt(item.getAttribute("data-page"), 10);
        openPdfPage(p);
      });
    });

    container.appendChild(card);
  });
}

function openPdfPage(pageNum) {
  currentPage = Math.max(1, Math.min(totalPages, pageNum));
  updatePdfView();

  document.querySelectorAll(".nav-pill").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".screen-view").forEach(s => s.classList.remove("active"));
  document.getElementById("tab-btn-pdf").classList.add("active");
  document.getElementById("screen-pdf").classList.add("active");
}

function updatePdfView() {
  document.getElementById("pdf-page-indicator").innerText = `PDF Page ${currentPage} of ${totalPages}`;
  document.getElementById("pdf-page-img").src = `pages/page_${currentPage - 1}.webp`;
}

function setupCalculators() {
  const weightInput = document.getElementById("patient-weight");

  function recalculate() {
    const w = parseFloat(weightInput.value) || 12.0;

    let hourlyRate = 0.0;
    if (w <= 10.0) {
      hourlyRate = w * 4.0;
    } else if (w <= 20.0) {
      hourlyRate = 40.0 + ((w - 10.0) * 2.0);
    } else {
      hourlyRate = 60.0 + ((w - 20.0) * 1.0);
    }

    const dailyTotal = hourlyRate * 24.0;

    document.getElementById("res-gir-val").innerText = `${hourlyRate.toFixed(1)} mL/hr`;
    document.getElementById("res-fluid-val").innerText = `${dailyTotal.toFixed(0)} mL/day`;

    renderDrugsList();
  }

  weightInput.addEventListener("input", recalculate);
}

function renderDrugsList() {
  const container = document.getElementById("drugs-calc-list");
  if (!container || drugsData.length === 0) return;
  container.innerHTML = "";

  const w = parseFloat(document.getElementById("patient-weight").value) || 12.0;

  drugsData.forEach(d => {
    const dose = (d.defaultDose * w).toFixed(2);
    const card = document.createElement("div");
    card.className = "section-card";
    card.style.marginTop = "10px";
    card.innerHTML = `
      <div class="sec-header">
        <div>
          <div class="sec-title">${d.name}</div>
          <div class="sec-meta" style="color:#0284c7; font-weight:600;">${d.category}</div>
        </div>
        <button class="page-badge">${dose} ${d.unit.replace('/kg','')}</button>
      </div>
      <div style="font-size:12px; color:#475569; margin-top:6px;"><strong>Indication:</strong> ${d.indication}</div>
      <div style="font-size:12px; color:#0f172a; margin-top:4px;"><strong>Rule:</strong> ${d.recipeRule}</div>
      <button class="btn-pdf-jump" style="margin-top:8px;">Formulary Page ${d.protocolPage}</button>
    `;
    card.querySelector(".btn-pdf-jump").addEventListener("click", () => openPdfPage(d.protocolPage));
    container.appendChild(card);
  });
}

function renderEmergencyCards() {
  const emergencyData = [
    { title: "1. Pediatric Resuscitation (PALS)", page: 5, border: "red-border", text: "• Unresponsive Child: Call for help, check pulse for 10s.\n• Pulse < 60 / No pulse: CPR (15:2 ratio for 2 rescuers).\n• Epinephrine 1:10,000 (0.1 mg/mL): 0.01 mg/kg IV/IO (0.1 mL/kg) Q3-5 min.\n• Defibrillation: 2 J/kg initial, 4 J/kg second shock." },
    { title: "2. Anaphylaxis Management", page: 34, border: "navy-border", text: "• Epinephrine 1:1000 (1 mg/mL) IM: 0.01 mg/kg IM into anterolateral thigh (Max 0.3-0.5 mg).\n• IV Normal Saline 20 mL/kg bolus for hypotension.\n• Diphenhydramine 1-2 mg/kg IV/IM + Methylprednisolone 1-2 mg/kg IV." },
    { title: "3. Status Asthmaticus Emergency", page: 39, border: "blue-border", text: "• Albuterol Nebulizer: 2.5-5.0 mg Q20 min x 3 doses.\n• Ipratropium Bromide: 250-500 mcg added to Albuterol.\n• Methylprednisolone: 2 mg/kg IV x 1, then 1 mg/kg Q6H.\n• Magnesium Sulfate: 50 mg/kg IV over 20 min (Max 2g)." },
    { title: "4. Pediatric Status Epilepticus", page: 50, border: "red-border", text: "• First Line (0-5 min): Lorazepam 0.1 mg/kg IV (Max 4 mg) or Midazolam 0.2 mg/kg IM/IN.\n• Second Line (10-20 min): Fosphenytoin 20 mg PE/kg IV or Keppra 60 mg/kg IV.\n• Refractory: Midazolam infusion 0.2 mg/kg loading, then 0.1-2.0 mg/kg/hr." }
  ];

  const container = document.getElementById("emergency-cards-list");
  container.innerHTML = "";

  emergencyData.forEach(e => {
    const card = document.createElement("div");
    card.className = `emergency-card ${e.border}`;
    card.innerHTML = `
      <div class="emergency-title">
        <span>${e.title}</span>
        <button class="btn-pdf-jump">PDF p.${e.page}</button>
      </div>
      <div class="emergency-text">${e.text}</div>
    `;
    card.querySelector(".btn-pdf-jump").addEventListener("click", () => openPdfPage(e.page));
    container.appendChild(card);
  });
}
