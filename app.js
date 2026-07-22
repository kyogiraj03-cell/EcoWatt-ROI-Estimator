// ==========================================================================
// 1. System Engineering Constants (Indian Standards Benchmark)
// ==========================================================================
const UTILITY_RATE_PER_KWH = 8.00;  // Average ₹8.00 per kWh electricity tariff
const PANEL_WATTAGE_KW = 0.44;      // 440W modern residential panel (0.44 kW)
const PANEL_SQ_FT = 20;             // Physical space taken per panel
const COST_PER_WATT = 50.00;        // Standard turnkey installation cost (~₹50/Watt)
const SYSTEM_EFFICIENCY = 0.80;     // 80% real-world efficiency factor
const STORAGE_KEY = 'ecowatt_saved_estimates';

// ==========================================================================
// 2. DOM Element Selectors
// ==========================================================================
const solarForm = document.getElementById('solar-form');
const monthlyBillInput = document.getElementById('monthly-bill');
const roofSizeInput = document.getElementById('roof-size');
const sunlightHoursInput = document.getElementById('sunlight-hours');

const outputPanels = document.getElementById('output-panels');
const outputSpace = document.getElementById('output-space');
const outputCost = document.getElementById('output-cost');
const outputRoi = document.getElementById('output-roi');

const btnSave = document.getElementById('btn-save');
const btnClearHistory = document.getElementById('btn-clear-history');
const historyList = document.getElementById('history-list');

let currentEstimate = null;

// ==========================================================================
// 3. LocalStorage Controller Functions
// ==========================================================================
function getStoredEstimates() {
  const rawData = localStorage.getItem(STORAGE_KEY);
  return rawData ? JSON.parse(rawData) : [];
}

function saveEstimatesToStorage(estimatesArray) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estimatesArray));
}

function renderHistory() {
  const estimates = getStoredEstimates();

  if (estimates.length === 0) {
    historyList.innerHTML = `
      <p class="empty-state">No saved estimates yet. Run a calculation and save it to compare!</p>
    `;
    btnClearHistory.classList.add('hidden');
    return;
  }

  btnClearHistory.classList.remove('hidden');

  historyList.innerHTML = estimates.map(item => `
    <div class="history-item" data-id="${item.id}" style="background: #f8fafc; padding: 1rem; margin-bottom: 0.75rem; border-radius: 8px; border: 1px solid var(--border-color); position: relative;">
      <button class="btn-delete" data-id="${item.id}" aria-label="Delete entry" style="position: absolute; top: 8px; right: 8px; background: none; border: none; color: var(--danger); font-weight: bold; cursor: pointer;">&times;</button>
      <strong style="display: block; font-size: 0.95rem; color: var(--primary);">₹${item.monthlyBill.toLocaleString()}/mo Bill Target</strong>
      <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.25rem;">
        <strong>${item.panelsNeeded}</strong> panels (${item.spaceRequired} sq. ft.)
      </p>
      <p style="font-size: 0.85rem; color: var(--text-main); margin-top: 0.25rem;">
        Cost: <strong>₹${item.upfrontCost.toLocaleString()}</strong> | ROI: <strong>${item.paybackYears} yrs</strong>
      </p>
    </div>
  `).join('');
}

// ==========================================================================
// 4. Core Calculator Engine
// ==========================================================================
solarForm.addEventListener('submit', function (event) {
  event.preventDefault();

  const monthlyBill = parseFloat(monthlyBillInput.value);
  const roofSize = parseFloat(roofSizeInput.value);
  const sunlightHours = parseFloat(sunlightHoursInput.value);

  if (isNaN(monthlyBill) || isNaN(roofSize) || isNaN(sunlightHours) || monthlyBill <= 0) {
    alert("Please enter valid positive numbers for all fields.");
    return;
  }

  // Formula Processing
  const dailyKwhTarget = (monthlyBill / UTILITY_RATE_PER_KWH) / 30;
  const requiredSystemKw = dailyKwhTarget / (sunlightHours * SYSTEM_EFFICIENCY);
  const panelsNeeded = Math.ceil(requiredSystemKw / PANEL_WATTAGE_KW);
  const spaceRequired = panelsNeeded * PANEL_SQ_FT;
  const upfrontCost = (panelsNeeded * (PANEL_WATTAGE_KW * 1000)) * COST_PER_WATT;
  const paybackYears = upfrontCost / (monthlyBill * 12);

  // DOM Updates
  outputPanels.textContent = panelsNeeded.toLocaleString();
  outputSpace.textContent = spaceRequired.toLocaleString();
  outputCost.textContent = Math.round(upfrontCost).toLocaleString();
  outputRoi.textContent = paybackYears.toFixed(1);

  // Boundary Validation Visual Check
  const spaceCard = outputSpace.closest('.result-card');
  if (spaceRequired > roofSize) {
    spaceCard.style.backgroundColor = '#fef2f2';
    spaceCard.style.borderLeftColor = 'var(--danger)';
  } else {
    spaceCard.style.backgroundColor = '#f1f5f9';
    spaceCard.style.borderLeftColor = 'var(--text-muted)';
  }

  // Active State Staging
  btnSave.disabled = false;

  currentEstimate = {
    id: Date.now(),
    monthlyBill,
    roofSize,
    sunlightHours,
    panelsNeeded,
    spaceRequired,
    upfrontCost: Math.round(upfrontCost),
    paybackYears: paybackYears.toFixed(1)
  };
});

// ==========================================================================
// 5. User Interaction & Persistence Events
// ==========================================================================
btnSave.addEventListener('click', function () {
  if (!currentEstimate) return;

  const estimates = getStoredEstimates();
  estimates.unshift(currentEstimate);
  saveEstimatesToStorage(estimates);
  renderHistory();

  btnSave.disabled = true;
  btnSave.textContent = "Saved!";
  
  setTimeout(() => {
    btnSave.textContent = "Save This Estimate";
  }, 2000);
});

historyList.addEventListener('click', function (event) {
  if (event.target.classList.contains('btn-delete')) {
    const idToDelete = Number(event.target.getAttribute('data-id'));
    const estimates = getStoredEstimates();
    const updatedEstimates = estimates.filter(item => item.id !== idToDelete);
    saveEstimatesToStorage(updatedEstimates);
    renderHistory();
  }
});

btnClearHistory.addEventListener('click', function () {
  if (confirm("Are you sure you want to clear all saved solar estimates?")) {
    localStorage.removeItem(STORAGE_KEY);
    renderHistory();
  }
});

document.addEventListener('DOMContentLoaded', renderHistory);