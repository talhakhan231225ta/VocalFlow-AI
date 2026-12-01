/**
 * VocaFlow AI - Single Page Application Core Controller
 * Comprehensive state management, views rendering, voice simulation, and interactive dashboards.
 */

// Application Global State
const state = {
  currentRoute: 'landing',
  activeDashboardTab: 'overview',
  currentTenantId: 'biz_dental',
  currentRole: 'business_owner', // business_owner, super_admin, staff
  businesses: [],
  currentBusiness: null,
  currentReceptionist: null,
  industryPresets: {},
  conversationHistory: [],
  isCallInProgress: false,
  isRecording: false,
  charts: {}
};

// ================= INITIALIZATION =================

document.addEventListener('DOMContentLoaded', async () => {
  await loadInitialData();
  setupEventListeners();
  renderApp();
});

async function loadInitialData() {
  try {
    const [bizRes, presetRes] = await Promise.all([
      fetch('/api/businesses'),
      fetch('/api/businesses/presets')
    ]);
    state.businesses = await bizRes.json();
    state.industryPresets = await presetRes.json();

    if (state.businesses.length > 0) {
      state.currentTenantId = state.businesses[0].id;
      await fetchTenantDetails(state.currentTenantId);
    }
    populateTenantDropdown();
  } catch (err) {
    console.error('Error initializing data:', err);
  }
}

async function fetchTenantDetails(bizId) {
  try {
    const res = await fetch(`/api/businesses/${bizId}`);
    const data = await res.json();
    state.currentBusiness = data.business;
    state.currentReceptionist = data.receptionist;
  } catch (err) {
    console.error('Error fetching tenant details:', err);
  }
}

function populateTenantDropdown() {
  const select = document.getElementById('tenantSelect');
  if (!select) return;
  select.innerHTML = state.businesses.map(b =>
    `<option value="${b.id}" ${b.id === state.currentTenantId ? 'selected' : ''}>${b.name} (${b.category})</option>`
  ).join('');
}

async function changeTenant(bizId) {
  state.currentTenantId = bizId;
  await fetchTenantDetails(bizId);
  renderApp();
}

function toggleRole() {
  if (state.currentRole === 'business_owner') {
    state.currentRole = 'staff';
    document.getElementById('currentRoleText').textContent = 'Staff View';
  } else if (state.currentRole === 'staff') {
    state.currentRole = 'super_admin';
    document.getElementById('currentRoleText').textContent = 'Super Admin';
    navigateTo('admin');
    return;
  } else {
    state.currentRole = 'business_owner';
    document.getElementById('currentRoleText').textContent = 'Owner';
  }
  renderApp();
}

function navigateTo(route, tab = null) {
  state.currentRoute = route;
  if (tab) state.activeDashboardTab = tab;

  // Update top nav active states
  ['landing', 'onboarding', 'dashboard', 'admin'].forEach(r => {
    const el = document.getElementById(`nav-${r}`);
    if (el) el.classList.toggle('active', r === route);
  });

  renderApp();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ================= MAIN VIEW ROUTER =================

function renderApp() {
  const container = document.getElementById('appContent');
  if (!container) return;

  switch (state.currentRoute) {
    case 'landing':
      renderLandingPage(container);
      break;
    case 'onboarding':
      renderOnboardingWizard(container);
      break;
    case 'dashboard':
      renderDashboard(container);
      break;
    case 'admin':
      renderAdminPortal(container);
      break;
    default:
      renderLandingPage(container);
  }

  // Refresh icons after DOM mutations
  setTimeout(() => {
    if (window.lucide) lucide.createIcons();
  }, 50);
}

// ================= 1. LANDING PAGE =================

function renderLandingPage(container) {
  const biz = state.currentBusiness || { name: "Apex Dentistry", category: "Dental Clinic" };
  const rec = state.currentReceptionist || { name: "Sarah" };

  container.innerHTML = `
    <!-- Hero Section -->
    <div style="text-align: center; max-width: 960px; margin: 40px auto 70px;">
      <div class="badge badge-purple" style="margin-bottom: 20px; padding: 6px 16px; font-size: 0.8rem;">
        <i data-lucide="sparkles" style="width: 14px; height: 14px;"></i>
        Next-Generation 24/7 AI Voice Receptionist for SMBs
      </div>
      <h1 style="font-size: 3.4rem; line-height: 1.15; margin-bottom: 24px;">
        Your AI Receptionist That <br><span class="text-gradient">Never Misses a Call.</span>
      </h1>
      <p style="font-size: 1.25rem; color: var(--text-secondary); line-height: 1.6; margin-bottom: 36px;">
        Answer every inbound phone call, book appointments in real-time, answer business FAQs, and capture high-intent leads — 24/7 with a human-like voice receptionist custom-trained on your business.
      </p>
      
      <div style="display: flex; justify-content: center; gap: 16px; flex-wrap: wrap;">
        <button class="btn btn-primary btn-lg" onclick="openDemoCallModal()">
          <i data-lucide="phone-call" style="width: 20px; height: 20px;"></i>
          <span>Talk to AI Receptionist Demo</span>
        </button>
        <button class="btn btn-secondary btn-lg" onclick="navigateTo('onboarding')">
          <i data-lucide="rocket" style="width: 20px; height: 20px;"></i>
          <span>Start 7-Day Free Trial</span>
        </button>
      </div>

      <!-- Live Trust Badges -->
      <div style="display: flex; justify-content: center; gap: 40px; margin-top: 50px; color: var(--text-muted); font-size: 0.9rem; flex-wrap: wrap;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <i data-lucide="check-circle" style="color: var(--success); width: 18px; height: 18px;"></i>
          <span>Zero Missed Calls</span>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <i data-lucide="calendar" style="color: var(--accent-primary); width: 18px; height: 18px;"></i>
          <span>2-Way Calendar Sync</span>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <i data-lucide="message-square" style="color: var(--accent-secondary); width: 18px; height: 18px;"></i>
          <span>Instant SMS Confirmations</span>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <i data-lucide="shield-check" style="color: var(--warning); width: 18px; height: 18px;"></i>
          <span>HIPAA & Privacy Ready</span>
        </div>
      </div>
    </div>

    <!-- Live Interactive Demo Widget Embed -->
    <div class="card" style="max-width: 900px; margin: 0 auto 80px; border-color: var(--border-glow); background: linear-gradient(180deg, rgba(30, 27, 75, 0.4) 0%, rgba(17, 24, 39, 0.8) 100%);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; border-bottom: 1px solid var(--border-color); padding-bottom: 16px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div class="brand-icon">
            <i data-lucide="volume-2" style="color: white; width: 20px; height: 20px;"></i>
          </div>
          <div>
            <h3 style="font-size: 1.2rem;">Live Interactive Receptionist Simulator</h3>
            <p style="font-size: 0.85rem; color: var(--text-secondary);">Currently demonstrating: <strong style="color: #fff;">${biz.name}</strong> (${biz.category})</p>
          </div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="openDemoCallModal()">
          <i data-lucide="maximize-2" style="width: 14px; height: 14px;"></i> Fullscreen Call
        </button>
      </div>

      <div style="background: rgba(0, 0, 0, 0.3); border-radius: var(--radius-md); padding: 20px; margin-bottom: 20px;">
        <div style="display: flex; gap: 12px; align-items: flex-start; margin-bottom: 14px;">
          <div class="brand-icon" style="width: 32px; height: 32px; flex-shrink: 0;">
            <i data-lucide="bot" style="color: white; width: 16px; height: 16px;"></i>
          </div>
          <div style="background: rgba(255, 255, 255, 0.08); padding: 12px 18px; border-radius: var(--radius-md); font-size: 0.95rem; line-height: 1.5;">
            "${rec.greeting || "Thank you for calling Apex Dentistry! This is Sarah, your AI receptionist. How can I help you today?"}"
          </div>
        </div>
      </div>

      <div style="display: flex; gap: 10px;">
        <input type="text" id="landingCallInput" class="form-control" style="flex: 1;" placeholder="Try asking: 'Can I book a dental cleaning tomorrow at 2 PM?'">
        <button class="btn btn-primary" onclick="testLandingCallPrompt()">
          <i data-lucide="send" style="width: 16px; height: 16px;"></i> Speak to AI
        </button>
      </div>
    </div>

    <!-- Problem vs Solution Section -->
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-bottom: 90px;">
      <div class="card" style="border-left: 4px solid var(--danger);">
        <div class="badge badge-danger" style="margin-bottom: 14px;">The Problem</div>
        <h3 style="font-size: 1.4rem; margin-bottom: 16px;">Traditional Phone Handling Loses You Thousands</h3>
        <ul style="list-style: none; display: flex; flex-direction: column; gap: 14px; color: var(--text-secondary); font-size: 0.95rem;">
          <li style="display: flex; gap: 10px;"><i data-lucide="x-circle" style="color: var(--danger); width: 20px; height: 20px; flex-shrink: 0;"></i> <strong>38% of business calls go unanswered</strong> during peak rush or after-hours.</li>
          <li style="display: flex; gap: 10px;"><i data-lucide="x-circle" style="color: var(--danger); width: 20px; height: 20px; flex-shrink: 0;"></i> Front desk staff is overwhelmed multitasking between in-person check-ins and ringing phones.</li>
          <li style="display: flex; gap: 10px;"><i data-lucide="x-circle" style="color: var(--danger); width: 20px; height: 20px; flex-shrink: 0;"></i> Human receptionists cost <strong>$3,500 - $4,500/month</strong> with limited working hours.</li>
          <li style="display: flex; gap: 10px;"><i data-lucide="x-circle" style="color: var(--danger); width: 20px; height: 20px; flex-shrink: 0;"></i> Lost callers immediately phone your competitors instead of leaving voicemails.</li>
        </ul>
      </div>

      <div class="card" style="border-left: 4px solid var(--success);">
        <div class="badge badge-success" style="margin-bottom: 14px;">The Solution</div>
        <h3 style="font-size: 1.4rem; margin-bottom: 16px;">VocaFlow AI Answers in 1 Ring, 24/7/365</h3>
        <ul style="list-style: none; display: flex; flex-direction: column; gap: 14px; color: var(--text-secondary); font-size: 0.95rem;">
          <li style="display: flex; gap: 10px;"><i data-lucide="check-circle-2" style="color: var(--success); width: 20px; height: 20px; flex-shrink: 0;"></i> <strong>100% call answer rate</strong> with zero wait time, 24 hours a day, 7 days a week.</li>
          <li style="display: flex; gap: 10px;"><i data-lucide="check-circle-2" style="color: var(--success); width: 20px; height: 20px; flex-shrink: 0;"></i> Instant calendar booking with automated Google & Outlook synchronization.</li>
          <li style="display: flex; gap: 10px;"><i data-lucide="check-circle-2" style="color: var(--success); width: 20px; height: 20px; flex-shrink: 0;"></i> Fully trained on your specific services, pricing, policies, and FAQs via RAG.</li>
          <li style="display: flex; gap: 10px;"><i data-lucide="check-circle-2" style="color: var(--success); width: 20px; height: 20px; flex-shrink: 0;"></i> From only <strong>$49/month</strong> — saves 90% of operational reception costs.</li>
        </ul>
      </div>
    </div>

    <!-- 13 Supported Industries Showcase -->
    <div style="margin-bottom: 90px;">
      <div style="text-align: center; margin-bottom: 40px;">
        <div class="badge badge-info" style="margin-bottom: 12px;">Tailored Intelligence</div>
        <h2 style="font-size: 2.3rem;">Pre-Trained for 13+ High-Value Industries</h2>
        <p style="color: var(--text-secondary); max-width: 600px; margin: 10px auto;">Every industry comes with specialized vocabulary, appointment workflows, and triage guardrails.</p>
      </div>

      <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-bottom: 30px;" id="industryTabs">
        ${Object.keys(state.industryPresets).map((key, idx) => `
          <button class="btn btn-secondary btn-sm ${key === 'dental' ? 'active' : ''}" style="${key === 'dental' ? 'background: var(--accent-gradient); color: #fff;' : ''}" onclick="previewIndustry('${key}', this)">
            ${state.industryPresets[key].category}
          </button>
        `).join('')}
      </div>

      <div class="card" id="industryPreviewCard" style="max-width: 800px; margin: 0 auto;">
        <!-- Injected dynamically -->
      </div>
    </div>

    <!-- Interactive ROI Calculator -->
    <div class="card" style="margin-bottom: 90px; background: linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(236, 72, 153, 0.05) 100%);">
      <div style="text-align: center; margin-bottom: 36px;">
        <div class="badge badge-purple" style="margin-bottom: 12px;">Financial ROI Impact</div>
        <h2 style="font-size: 2.2rem;">Calculate Your Revenue Recovered</h2>
        <p style="color: var(--text-secondary);">See how much extra revenue VocaFlow AI will generate by capturing missed opportunities.</p>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: center;">
        <div>
          <div class="form-group">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <label class="form-label">Monthly Inbound Calls:</label>
              <strong id="roiCallCountText" style="color: var(--accent-primary);">350 calls</strong>
            </div>
            <input type="range" id="roiCallSlider" min="50" max="2000" step="50" value="350" class="form-control" style="cursor: pointer;" oninput="updateROICalculation()">
          </div>

          <div class="form-group">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <label class="form-label">Average Appointment Ticket Value:</label>
              <strong id="roiTicketText" style="color: var(--success);">$180</strong>
            </div>
            <input type="range" id="roiTicketSlider" min="30" max="1500" step="10" value="180" class="form-control" style="cursor: pointer;" oninput="updateROICalculation()">
          </div>

          <div class="form-group">
            <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
              <label class="form-label">AI Booking Conversion Rate:</label>
              <strong id="roiConvText" style="color: var(--accent-secondary);">25%</strong>
            </div>
            <input type="range" id="roiConvSlider" min="10" max="50" step="1" value="25" class="form-control" style="cursor: pointer;" oninput="updateROICalculation()">
          </div>
        </div>

        <div style="background: rgba(0, 0, 0, 0.4); border-radius: var(--radius-lg); padding: 32px; border: 1px solid var(--border-glow); text-align: center;">
          <span style="font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); font-weight: 700;">Estimated Monthly Revenue Generated</span>
          <div id="roiRevenueResult" style="font-size: 3rem; font-weight: 800; margin: 12px 0;" class="text-gradient">$15,750 / mo</div>
          <div style="font-size: 0.95rem; color: var(--text-secondary); margin-bottom: 20px;">
            Based on recovering <strong id="roiBookingsCount" style="color: #fff;">88 booked appointments</strong> every month.
          </div>
          <button class="btn btn-primary" style="width: 100%;" onclick="navigateTo('onboarding')">
            Claim Your Revenue with 7-Day Trial
          </button>
        </div>
      </div>
    </div>

    <!-- Pricing Section -->
    <div style="margin-bottom: 90px;" id="pricingSection">
      <div style="text-align: center; margin-bottom: 36px;">
        <div class="badge badge-success" style="margin-bottom: 12px;">Simple, Transparent Pricing</div>
        <h2 style="font-size: 2.4rem;">Plans Built to Scale Your Business</h2>
        <p style="color: var(--text-secondary); max-width: 540px; margin: 10px auto;">No hidden fees. Every plan includes dedicated phone numbers, calendar sync, and unlimited knowledge updates.</p>
      </div>

      <div class="pricing-grid">
        <!-- Starter -->
        <div class="pricing-card">
          <h3 style="font-size: 1.4rem;">Starter</h3>
          <p style="color: var(--text-secondary); font-size: 0.85rem; margin: 6px 0 20px;">For solo practitioners and small boutiques.</p>
          <div style="font-size: 2.8rem; font-weight: 800; margin-bottom: 20px;">$49 <span style="font-size: 1rem; color: var(--text-muted); font-weight: 400;">/ month</span></div>
          <button class="btn btn-secondary" style="width: 100%; margin-bottom: 24px;" onclick="navigateTo('onboarding')">Start 7-Day Free Trial</button>
          <ul style="list-style: none; display: flex; flex-direction: column; gap: 12px; font-size: 0.9rem; color: var(--text-secondary);">
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> 200 AI Voice Minutes</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> 1 Dedicated Phone Number</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Automated Calendar Booking</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Standard Knowledge Base</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Email Transcripts & Summaries</li>
          </ul>
        </div>

        <!-- Growth -->
        <div class="pricing-card popular">
          <div class="badge badge-purple" style="position: absolute; top: -12px; right: 24px;">Most Popular</div>
          <h3 style="font-size: 1.4rem;">Growth</h3>
          <p style="color: var(--text-secondary); font-size: 0.85rem; margin: 6px 0 20px;">Ideal for busy clinics, law firms & home services.</p>
          <div style="font-size: 2.8rem; font-weight: 800; margin-bottom: 20px;">$149 <span style="font-size: 1rem; color: var(--text-muted); font-weight: 400;">/ month</span></div>
          <button class="btn btn-primary" style="width: 100%; margin-bottom: 24px;" onclick="navigateTo('onboarding')">Start 7-Day Free Trial</button>
          <ul style="list-style: none; display: flex; flex-direction: column; gap: 12px; font-size: 0.9rem; color: var(--text-secondary);">
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> <strong>1,000 AI Voice Minutes</strong></li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> 2 Dedicated Phone Numbers</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Google & Outlook 2-Way Sync</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Automated SMS Confirmations & Reminders</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Full CRM Lead Pipeline</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Live Call Transfer to Staff</li>
          </ul>
        </div>

        <!-- Pro -->
        <div class="pricing-card">
          <h3 style="font-size: 1.4rem;">Pro Agency</h3>
          <p style="color: var(--text-secondary); font-size: 0.85rem; margin: 6px 0 20px;">For high-volume multi-location businesses.</p>
          <div style="font-size: 2.8rem; font-weight: 800; margin-bottom: 20px;">$299 <span style="font-size: 1rem; color: var(--text-muted); font-weight: 400;">/ month</span></div>
          <button class="btn btn-secondary" style="width: 100%; margin-bottom: 24px;" onclick="navigateTo('onboarding')">Start 7-Day Free Trial</button>
          <ul style="list-style: none; display: flex; flex-direction: column; gap: 12px; font-size: 0.9rem; color: var(--text-secondary);">
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> <strong>3,000 AI Voice Minutes</strong></li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> 5 Dedicated Phone Numbers</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Custom Neural Voice Cloning</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Multi-Location Routing</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> Webhook & Zapier API Integrations</li>
            <li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 16px; height: 16px;"></i> 24/7 Priority SLA & Account Manager</li>
          </ul>
        </div>
      </div>
    </div>

    <!-- FAQ Accordion -->
    <div style="max-width: 800px; margin: 0 auto 90px;">
      <div style="text-align: center; margin-bottom: 36px;">
        <h2 style="font-size: 2rem;">Frequently Asked Questions</h2>
      </div>

      <div style="display: flex; flex-direction: column; gap: 14px;">
        <div class="card" style="padding: 18px 24px;">
          <h4 style="font-size: 1.05rem; margin-bottom: 8px;">How does the AI receptionist connect to my phone number?</h4>
          <p style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5;">You can either get a brand new dedicated phone number directly from VocaFlow, or forward calls from your existing business carrier (AT&T, Verizon, RingCentral, etc.) conditionally when busy or after-hours.</p>
        </div>
        <div class="card" style="padding: 18px 24px;">
          <h4 style="font-size: 1.05rem; margin-bottom: 8px;">Will the AI accidentally invent prices or book double appointments?</h4>
          <p style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5;">Never. VocaFlow AI operates with strict deterministic guardrails. It queries your live calendar API in real time and only confirms available slots. For questions outside your knowledge base, it politely offers a staff callback.</p>
        </div>
        <div class="card" style="padding: 18px 24px;">
          <h4 style="font-size: 1.05rem; margin-bottom: 8px;">Can it transfer emergency calls to a human doctor or staff?</h4>
          <p style="color: var(--text-secondary); font-size: 0.9rem; line-height: 1.5;">Yes! You configure high-priority trigger words (e.g. severe toothache, water pipe burst, urgent legal notice) and a destination phone number. The AI will instantly transfer the live caller directly to your team.</p>
        </div>
      </div>
    </div>

    <!-- Final Call to Action -->
    <div class="card" style="text-align: center; padding: 60px 40px; margin-bottom: 40px; background: linear-gradient(135deg, rgba(99, 102, 241, 0.2) 0%, rgba(236, 72, 153, 0.2) 100%); border-color: var(--border-glow);">
      <h2 style="font-size: 2.6rem; margin-bottom: 16px;">Ready to Never Miss Another Customer Call?</h2>
      <p style="font-size: 1.15rem; color: var(--text-secondary); max-width: 600px; margin: 0 auto 32px;">
        Set up your custom AI receptionist in under 3 minutes with our 12-step guided onboarding wizard.
      </p>
      <button class="btn btn-primary btn-lg" onclick="navigateTo('onboarding')">
        <i data-lucide="rocket" style="width: 20px; height: 20px;"></i>
        <span>Start 7-Day Free Trial Today</span>
      </button>
    </div>
  `;

  // Render initial industry preset preview
  previewIndustry('dental');
}

function previewIndustry(industryKey, btnElement = null) {
  const data = state.industryPresets[industryKey];
  if (!data) return;

  if (btnElement) {
    const tabs = document.querySelectorAll('#industryTabs button');
    tabs.forEach(b => {
      b.style.background = 'rgba(255, 255, 255, 0.05)';
      b.style.color = 'var(--text-primary)';
    });
    btnElement.style.background = 'var(--accent-gradient)';
    btnElement.style.color = '#fff';
  }

  const card = document.getElementById('industryPreviewCard');
  if (!card) return;

  card.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px;">
      <div>
        <span class="badge badge-purple" style="margin-bottom: 8px;">${data.category}</span>
        <h3 style="font-size: 1.4rem;">${data.name}</h3>
        <p style="color: var(--text-muted); font-size: 0.85rem;">Preset Receptionist: <strong>${data.receptionist_name}</strong> (${data.personality.toUpperCase()} tone)</p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="switchPresetAndTest('${industryKey}')">
        <i data-lucide="play" style="width: 14px; height: 14px;"></i> Test Live Demo Call
      </button>
    </div>

    <div style="background: rgba(0, 0, 0, 0.3); padding: 16px; border-radius: var(--radius-md); margin-bottom: 20px;">
      <span style="font-size: 0.75rem; color: var(--accent-primary); font-weight: 700; text-transform: uppercase;">Standard AI Spoken Greeting:</span>
      <p style="font-size: 0.95rem; margin-top: 6px; line-height: 1.5; color: var(--text-primary);">"${data.greeting}"</p>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
      <div>
        <h4 style="font-size: 0.85rem; color: var(--text-muted); text-transform: uppercase; margin-bottom: 8px;">Preloaded Services</h4>
        <ul style="list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 0.85rem;">
          ${data.services.slice(0, 3).map(s => `<li>• <strong>${s.name}</strong> - $${s.price} (${s.duration} min)</li>`).join('')}
        </ul>
      </div>
      <div>
        <h4 style="font-size: 0.85rem; color: var(--text-muted); text-transform: uppercase; margin-bottom: 8px;">Included Knowledge FAQs</h4>
        <ul style="list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 0.85rem;">
          ${data.faqs.map(f => `<li>• <strong>${f.title}</strong> (${f.category})</li>`).join('')}
        </ul>
      </div>
    </div>
  `;
}

function switchPresetAndTest(key) {
  const biz = state.businesses.find(b => b.slug === key);
  if (biz) {
    changeTenant(biz.id);
  }
  openDemoCallModal();
}

function updateROICalculation() {
  const calls = parseInt(document.getElementById('roiCallSlider').value);
  const ticket = parseInt(document.getElementById('roiTicketSlider').value);
  const conv = parseInt(document.getElementById('roiConvSlider').value);

  document.getElementById('roiCallCountText').textContent = `${calls} calls`;
  document.getElementById('roiTicketText').textContent = `$${ticket}`;
  document.getElementById('roiConvText').textContent = `${conv}%`;

  const bookings = Math.round(calls * (conv / 100));
  const revenue = bookings * ticket;

  document.getElementById('roiBookingsCount').textContent = `${bookings} booked appointments`;
  document.getElementById('roiRevenueResult').textContent = `$${revenue.toLocaleString()} / mo`;
}

function testLandingCallPrompt() {
  const input = document.getElementById('landingCallInput');
  const val = input ? input.value : "";
  openDemoCallModal(val || "Can I book a dental cleaning tomorrow at 2 PM?");
}

// ================= 2. 12-STEP BUSINESS ONBOARDING WIZARD =================

let onboardingStep = 1;
let onboardingData = {
  name: "",
  category: "Dental Clinic",
  address: "100 Main Street, Suite 400",
  phone: "+1 (555) 300-8800",
  email: "owner@mybusiness.com",
  business_hours: {},
  services: [
    { name: "Initial Consultation", price: 120, duration: 30, description: "Full preliminary review" },
    { name: "Comprehensive Service", price: 250, duration: 60, description: "Standard complete procedure" }
  ],
  appointment_duration: 30,
  staff_members: [{ name: "Dr. Lead Specialist", role: "Primary Provider" }],
  calendar_type: "Google Calendar",
  receptionist_name: "Sarah",
  personality: "friendly",
  voice_id: "en-US-JennyNeural",
  greeting: ""
};

function renderOnboardingWizard(container) {
  const totalSteps = 12;

  container.innerHTML = `
    <div style="max-width: 800px; margin: 30px auto;">
      <div style="text-align: center; margin-bottom: 28px;">
        <span class="badge badge-purple" style="margin-bottom: 8px;">Business Onboarding</span>
        <h2 style="font-size: 2.2rem;">Configure Your AI Receptionist</h2>
        <p style="color: var(--text-secondary); font-size: 0.95rem;">Step ${onboardingStep} of ${totalSteps}</p>
      </div>

      <!-- Step Progress Circles -->
      <div class="stepper-header">
        ${Array.from({ length: totalSteps }, (_, i) => i + 1).map(s => `
          <div class="step-circle ${s === onboardingStep ? 'active' : (s < onboardingStep ? 'completed' : '')}">
            ${s < onboardingStep ? '✓' : s}
          </div>
        `).join('')}
      </div>

      <div class="card" style="padding: 36px;" id="onboardingCard">
        ${renderOnboardingStepContent(onboardingStep)}
      </div>
    </div>
  `;
}

function renderOnboardingStepContent(step) {
  switch (step) {
    case 1:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 1: What is your Business Name?</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 24px;">This name will be announced by your AI receptionist in greetings and SMS confirmations.</p>
        <div class="form-group">
          <label class="form-label">Business Name</label>
          <input type="text" id="ob_name" class="form-control" value="${onboardingData.name || 'Aura Health & Dental'}" placeholder="e.g. Aura Health & Dental">
        </div>
        <div style="display: flex; justify-content: flex-end; margin-top: 24px;">
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: Business Category →</button>
        </div>
      `;
    case 2:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 2: Select Your Industry Category</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 24px;">We'll automatically tailor the conversational vocabulary and booking logic.</p>
        <div class="form-group">
          <label class="form-label">Industry</label>
          <select id="ob_category" class="form-control" onchange="autofillIndustryPreset(this.value)">
            ${Object.keys(state.industryPresets).map(k => `
              <option value="${state.industryPresets[k].category}">${state.industryPresets[k].category}</option>
            `).join('')}
          </select>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 24px;">
          <button class="btn btn-secondary" onclick="prevOnboardingStep()">← Back</button>
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: Address →</button>
        </div>
      `;
    case 3:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 3: Business Address & Timezone</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 24px;">The AI uses this to give directions and calculate appointment time slots.</p>
        <div class="form-group">
          <label class="form-label">Physical Address</label>
          <input type="text" id="ob_address" class="form-control" value="${onboardingData.address}">
        </div>
        <div class="form-group">
          <label class="form-label">Timezone</label>
          <select id="ob_tz" class="form-control">
            <option value="America/New_York">Eastern Time (US & Canada)</option>
            <option value="America/Chicago">Central Time (US & Canada)</option>
            <option value="America/Denver">Mountain Time (US & Canada)</option>
            <option value="America/Los_Angeles">Pacific Time (US & Canada)</option>
          </select>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 24px;">
          <button class="btn btn-secondary" onclick="prevOnboardingStep()">← Back</button>
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: Phone Number →</button>
        </div>
      `;
    case 4:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 4: Business Phone & Email</h3>
        <div class="form-group">
          <label class="form-label">Primary Business Phone</label>
          <input type="text" id="ob_phone" class="form-control" value="${onboardingData.phone}">
        </div>
        <div class="form-group">
          <label class="form-label">Owner Notification Email</label>
          <input type="email" id="ob_email" class="form-control" value="${onboardingData.email}">
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 24px;">
          <button class="btn btn-secondary" onclick="prevOnboardingStep()">← Back</button>
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: Business Hours →</button>
        </div>
      `;
    case 5:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 5: Business Hours</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 20px;">The AI will only offer appointment slots within these operating windows.</p>
        <div style="display: flex; flex-direction: column; gap: 8px; font-size: 0.9rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.03); padding: 8px 12px; border-radius: 6px;">
            <span>Monday - Friday</span>
            <strong>8:30 AM - 5:30 PM</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.03); padding: 8px 12px; border-radius: 6px;">
            <span>Saturday</span>
            <strong>9:00 AM - 1:00 PM</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; background: rgba(255,255,255,0.03); padding: 8px 12px; border-radius: 6px;">
            <span>Sunday</span>
            <span style="color: var(--danger);">CLOSED</span>
          </div>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 24px;">
          <button class="btn btn-secondary" onclick="prevOnboardingStep()">← Back</button>
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: Services →</button>
        </div>
      `;
    case 6:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 6: Services Offered</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 20px;">Configure your core service offerings.</p>
        <div id="serviceListInputs" style="display: flex; flex-direction: column; gap: 10px;">
          ${onboardingData.services.map((s, idx) => `
            <div style="display: flex; gap: 8px;">
              <input type="text" class="form-control" value="${s.name}" style="flex: 2;" placeholder="Service Name">
              <input type="number" class="form-control" value="${s.price}" style="flex: 1;" placeholder="Price ($)">
            </div>
          `).join('')}
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 24px;">
          <button class="btn btn-secondary" onclick="prevOnboardingStep()">← Back</button>
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: Service Prices →</button>
        </div>
      `;
    case 7:
    case 8:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 7 & 8: Pricing & Slot Duration</h3>
        <div class="form-group">
          <label class="form-label">Default Appointment Slot Duration (minutes)</label>
          <select id="ob_duration" class="form-control">
            <option value="20">20 Minutes</option>
            <option value="30" selected>30 Minutes (Recommended)</option>
            <option value="45">45 Minutes</option>
            <option value="60">60 Minutes</option>
          </select>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 24px;">
          <button class="btn btn-secondary" onclick="prevOnboardingStep()">← Back</button>
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: Staff Members →</button>
        </div>
      `;
    case 9:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 9: Staff & Service Providers</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 20px;">Add the providers or clinicians who service appointments.</p>
        <div class="form-group">
          <label class="form-label">Primary Specialist / Doctor</label>
          <input type="text" id="ob_staff" class="form-control" value="Lead Specialist Doctor">
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 24px;">
          <button class="btn btn-secondary" onclick="prevOnboardingStep()">← Back</button>
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: Calendar Connection →</button>
        </div>
      `;
    case 10:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 10: Connect Your Calendar</h3>
        <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 20px;">Choose where AI receptionist should read and write confirmed bookings.</p>
        <div style="display: flex; flex-direction: column; gap: 12px;">
          <div class="card" style="padding: 16px; display: flex; justify-content: space-between; align-items: center; border-color: var(--accent-primary);">
            <div style="display: flex; align-items: center; gap: 12px;">
              <i data-lucide="calendar" style="color: var(--accent-primary); width: 24px; height: 24px;"></i>
              <div>
                <strong>Google Calendar Sync</strong>
                <div style="font-size: 0.8rem; color: var(--text-secondary);">2-Way automatic synchronization</div>
              </div>
            </div>
            <span class="badge badge-success">Connected</span>
          </div>
          <div class="card" style="padding: 16px; display: flex; justify-content: space-between; align-items: center;">
            <div style="display: flex; align-items: center; gap: 12px;">
              <i data-lucide="calendar" style="color: var(--info); width: 24px; height: 24px;"></i>
              <div>
                <strong>Microsoft Outlook 365</strong>
                <div style="font-size: 0.8rem; color: var(--text-secondary);">Enterprise exchange calendar</div>
              </div>
            </div>
            <button class="btn btn-secondary btn-sm">Connect</button>
          </div>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 24px;">
          <button class="btn btn-secondary" onclick="prevOnboardingStep()">← Back</button>
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: AI Personality & Voice →</button>
        </div>
      `;
    case 11:
      return `
        <h3 style="font-size: 1.3rem; margin-bottom: 12px;">Step 11: AI Receptionist Personality & Voice</h3>
        <div class="form-group">
          <label class="form-label">Receptionist Name</label>
          <input type="text" id="ob_rec_name" class="form-control" value="${onboardingData.receptionist_name}">
        </div>
        <div class="form-group">
          <label class="form-label">Tone & Personality</label>
          <select id="ob_personality" class="form-control">
            <option value="professional">Professional & Crisp</option>
            <option value="friendly" selected>Friendly & Warm</option>
            <option value="warm">Empathetic & Caring</option>
            <option value="luxury">Luxury & Sophisticated</option>
            <option value="casual">Casual & Relaxed</option>
            <option value="medical_professional">Medical Clinical Assistant</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Neural Spoken Voice</label>
          <select id="ob_voice" class="form-control">
            <option value="en-US-JennyNeural">Jenny (Female - Warm & Natural)</option>
            <option value="en-US-GuyNeural">Guy (Male - Confident & Professional)</option>
            <option value="en-US-AriaNeural">Aria (Female - Clinical & Clear)</option>
            <option value="en-GB-SoniaNeural">Sonia (Female - British Luxury)</option>
          </select>
        </div>
        <div style="display: flex; justify-content: space-between; margin-top: 24px;">
          <button class="btn btn-secondary" onclick="prevOnboardingStep()">← Back</button>
          <button class="btn btn-primary" onclick="nextOnboardingStep()">Next: Activate AI Receptionist →</button>
        </div>
      `;
    case 12:
      return `
        <div style="text-align: center;">
          <div class="brand-icon" style="width: 56px; height: 56px; margin: 0 auto 16px;">
            <i data-lucide="check" style="color: white; width: 32px; height: 32px;"></i>
          </div>
          <h3 style="font-size: 1.6rem; margin-bottom: 8px;">Step 12: Activate Your AI Receptionist!</h3>
          <p style="color: var(--text-secondary); font-size: 0.95rem; max-width: 500px; margin: 0 auto 24px;">
            We have generated your custom dynamic system prompt, knowledge index, and dedicated voice routing channel.
          </p>

          <div class="card" style="text-align: left; margin-bottom: 24px; background: rgba(0, 0, 0, 0.4);">
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
              <span style="color: var(--text-muted); font-size: 0.85rem;">Business:</span>
              <strong id="summaryBizName">${onboardingData.name || 'Apex Dentistry'}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
              <span style="color: var(--text-muted); font-size: 0.85rem;">AI Receptionist:</span>
              <strong>${onboardingData.receptionist_name} (${onboardingData.personality})</strong>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--text-muted); font-size: 0.85rem;">Trial Status:</span>
              <span class="badge badge-success">7 Days Free Trial Active</span>
            </div>
          </div>

          <button class="btn btn-primary btn-lg" style="width: 100%;" onclick="completeOnboarding()">
            <i data-lucide="sparkles" style="width: 20px; height: 20px;"></i>
            <span>Launch Dashboard & Start Answering Calls</span>
          </button>
        </div>
      `;
    default:
      return ``;
  }
}

function nextOnboardingStep() {
  if (onboardingStep === 1) {
    const el = document.getElementById('ob_name');
    if (el) onboardingData.name = el.value;
  }
  if (onboardingStep < 12) {
    onboardingStep++;
    renderApp();
  }
}

function prevOnboardingStep() {
  if (onboardingStep > 1) {
    onboardingStep--;
    renderApp();
  }
}

async function completeOnboarding() {
  try {
    const res = await fetch('/api/businesses/onboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: onboardingData.name || "Aura Premier Health",
        category: onboardingData.category || "Medical Clinic",
        address: onboardingData.address || "100 Main St, Suite 400",
        phone: onboardingData.phone || "+1 (555) 300-8800",
        email: onboardingData.email || "owner@myaura.com",
        receptionist_name: onboardingData.receptionist_name || "Sarah",
        personality: onboardingData.personality || "friendly",
        voice_id: onboardingData.voice_id || "en-US-JennyNeural",
        services: onboardingData.services
      })
    });
    const data = await res.json();
    if (data.success) {
      await loadInitialData();
      state.currentTenantId = data.business_id;
      navigateTo('dashboard', 'overview');
      alert(`🎉 Congratulation! Your AI receptionist '${data.business.name}' is now live and answering calls.`);
    }
  } catch (err) {
    console.error('Error completing onboarding:', err);
    navigateTo('dashboard', 'overview');
  }
}

// ================= 3. BUSINESS OWNER & STAFF DASHBOARD =================

function renderDashboard(container) {
  const biz = state.currentBusiness || { name: "Apex Dentistry", category: "Dental Clinic" };
  const rec = state.currentReceptionist || { name: "Sarah" };

  container.innerHTML = `
    <div class="dashboard-layout">
      <!-- Left Sidebar Navigation -->
      <aside class="sidebar">
        <div style="padding: 12px 14px 16px; border-bottom: 1px solid var(--border-color); margin-bottom: 10px;">
          <div style="font-weight: 700; font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${biz.name}</div>
          <span class="badge badge-success" style="font-size: 0.65rem; margin-top: 4px;">● AI Live on Phone</span>
        </div>

        <div class="sidebar-title">Operations</div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'overview' ? 'active' : ''}" onclick="switchDashboardTab('overview')">
          <i data-lucide="layout-dashboard" style="width: 18px; height: 18px;"></i>
          <span>Overview</span>
        </div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'calls' ? 'active' : ''}" onclick="switchDashboardTab('calls')">
          <i data-lucide="phone" style="width: 18px; height: 18px;"></i>
          <span>Calls & Transcripts</span>
        </div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'appointments' ? 'active' : ''}" onclick="switchDashboardTab('appointments')">
          <i data-lucide="calendar" style="width: 18px; height: 18px;"></i>
          <span>Appointments</span>
        </div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'leads' ? 'active' : ''}" onclick="switchDashboardTab('leads')">
          <i data-lucide="users" style="width: 18px; height: 18px;"></i>
          <span>Leads & CRM</span>
        </div>

        <div class="sidebar-title">Intelligence</div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'receptionist' ? 'active' : ''}" onclick="switchDashboardTab('receptionist')">
          <i data-lucide="bot" style="width: 18px; height: 18px;"></i>
          <span>Receptionist Studio</span>
        </div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'knowledge' ? 'active' : ''}" onclick="switchDashboardTab('knowledge')">
          <i data-lucide="book-open" style="width: 18px; height: 18px;"></i>
          <span>Knowledge & RAG</span>
        </div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'sms' ? 'active' : ''}" onclick="switchDashboardTab('sms')">
          <i data-lucide="message-square" style="width: 18px; height: 18px;"></i>
          <span>SMS Automation</span>
        </div>

        <div class="sidebar-title">Financial & Admin</div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'analytics' ? 'active' : ''}" onclick="switchDashboardTab('analytics')">
          <i data-lucide="trending-up" style="width: 18px; height: 18px;"></i>
          <span>ROI Analytics</span>
        </div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'billing' ? 'active' : ''}" onclick="switchDashboardTab('billing')">
          <i data-lucide="credit-card" style="width: 18px; height: 18px;"></i>
          <span>Billing & Plan</span>
        </div>
        <div class="sidebar-btn ${state.activeDashboardTab === 'settings' ? 'active' : ''}" onclick="switchDashboardTab('settings')">
          <i data-lucide="settings" style="width: 18px; height: 18px;"></i>
          <span>Settings</span>
        </div>
      </aside>

      <!-- Right Main Dashboard Content -->
      <section id="dashboardMainArea">
        <!-- Rendered dynamically by tab -->
      </section>
    </div>
  `;

  renderDashboardSubTab();
}

function switchDashboardTab(tab) {
  state.activeDashboardTab = tab;
  renderDashboardSubTab();
}

async function renderDashboardSubTab() {
  const container = document.getElementById('dashboardMainArea');
  if (!container) return;

  switch (state.activeDashboardTab) {
    case 'overview':
      await renderOverviewTab(container);
      break;
    case 'calls':
      await renderCallsTab(container);
      break;
    case 'appointments':
      await renderAppointmentsTab(container);
      break;
    case 'leads':
      await renderLeadsTab(container);
      break;
    case 'receptionist':
      await renderReceptionistStudioTab(container);
      break;
    case 'knowledge':
      await renderKnowledgeTab(container);
      break;
    case 'sms':
      await renderSMSTab(container);
      break;
    case 'analytics':
      await renderAnalyticsTab(container);
      break;
    case 'billing':
      await renderBillingTab(container);
      break;
    case 'settings':
      renderSettingsTab(container);
      break;
    default:
      await renderOverviewTab(container);
  }

  if (window.lucide) lucide.createIcons();
}

// ----------------- SUBTAB: OVERVIEW -----------------

async function renderOverviewTab(container) {
  try {
    const [analyticsRes, callsRes] = await Promise.all([
      fetch(`/api/analytics/${state.currentTenantId}`),
      fetch(`/api/calls?business_id=${state.currentTenantId}`)
    ]);
    const analytics = await analyticsRes.json();
    const calls = await callsRes.json();
    const m = analytics.metrics;

    container.innerHTML = `
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h2 style="font-size: 1.8rem; font-weight: 800;">Executive Dashboard</h2>
          <p style="color: var(--text-secondary); font-size: 0.9rem;">Real-time AI voice activity, bookings, and revenue metrics.</p>
        </div>
        <button class="btn btn-primary btn-sm" onclick="openDemoCallModal()">
          <i data-lucide="phone-call" style="width: 16px; height: 16px;"></i> Test Live Phone Call
        </button>
      </div>

      <!-- KPI Stat Grid -->
      <div class="stat-grid">
        <div class="card stat-card">
          <span class="stat-label">Calls Today</span>
          <div class="stat-value">${m.calls_today}</div>
          <span class="badge badge-success" style="width: fit-content;">+18% vs yesterday</span>
        </div>
        <div class="card stat-card">
          <span class="stat-label">Appointments Booked</span>
          <div class="stat-value">${m.appointments_booked}</div>
          <span class="badge badge-purple" style="width: fit-content;">AI Automated</span>
        </div>
        <div class="card stat-card">
          <span class="stat-label">Leads Captured</span>
          <div class="stat-value">${m.leads_generated}</div>
          <span class="badge badge-info" style="width: fit-content;">CRM Ingestion</span>
        </div>
        <div class="card stat-card">
          <span class="stat-label">Estimated Revenue Generated</span>
          <div class="stat-value text-gradient">$${m.estimated_revenue_generated.toLocaleString()}</div>
          <span class="badge badge-success" style="width: fit-content;">${m.roi_multiple}x ROI</span>
        </div>
      </div>

      <!-- Interactive Charts -->
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 24px; margin-bottom: 28px;">
        <div class="card">
          <h3 style="font-size: 1.1rem; margin-bottom: 16px;">Call Volume & Appointments Trend</h3>
          <canvas id="overviewTrendsChart" height="120"></canvas>
        </div>
        <div class="card">
          <h3 style="font-size: 1.1rem; margin-bottom: 16px;">Call Outcomes Breakdown</h3>
          <canvas id="overviewDonutChart" height="120"></canvas>
        </div>
      </div>

      <!-- Recent Calls Live Feed -->
      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px;">
          <h3 style="font-size: 1.15rem;">Recent Inbound Calls</h3>
          <button class="btn btn-secondary btn-sm" onclick="switchDashboardTab('calls')">View All Calls →</button>
        </div>
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Caller</th>
                <th>Phone</th>
                <th>Duration</th>
                <th>Outcome</th>
                <th>AI Summary</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${calls.slice(0, 5).map(c => `
                <tr>
                  <td><strong>${c.caller_name}</strong></td>
                  <td>${c.caller_phone}</td>
                  <td>${Math.floor(c.duration / 60)}m ${c.duration % 60}s</td>
                  <td><span class="badge ${getOutcomeBadgeClass(c.outcome)}">${c.outcome.replace('_', ' ')}</span></td>
                  <td style="max-width: 320px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-secondary);">${c.summary}</td>
                  <td>
                    <button class="btn btn-secondary btn-sm" onclick="viewCallDetails('${c.id}')">
                      <i data-lucide="eye" style="width: 12px; height: 12px;"></i> View
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Render Charts
    setTimeout(() => {
      initOverviewCharts(analytics.charts);
    }, 100);

  } catch (err) {
    container.innerHTML = `<div class="card">Error loading overview: ${err.message}</div>`;
  }
}

function initOverviewCharts(chartData) {
  const lineCtx = document.getElementById('overviewTrendsChart');
  if (lineCtx) {
    new Chart(lineCtx, {
      type: 'line',
      data: {
        labels: chartData.days,
        datasets: [
          {
            label: 'Inbound Calls',
            data: chartData.calls,
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            tension: 0.35,
            fill: true
          },
          {
            label: 'Appointments Booked',
            data: chartData.bookings,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            tension: 0.35,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: '#9ca3af' } } },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#9ca3af' } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#9ca3af' } }
        }
      }
    });
  }

  const donutCtx = document.getElementById('overviewDonutChart');
  if (donutCtx) {
    const outcomes = chartData.outcomes_breakdown;
    new Chart(donutCtx, {
      type: 'doughnut',
      data: {
        labels: Object.keys(outcomes),
        datasets: [{
          data: Object.values(outcomes),
          backgroundColor: ['#10b981', '#6366f1', '#f59e0b', '#ec4899', '#3b82f6']
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom', labels: { color: '#9ca3af', boxWidth: 12 } } }
      }
    });
  }
}

function getOutcomeBadgeClass(outcome) {
  switch (outcome) {
    case 'appointment_booked': return 'badge-success';
    case 'lead_created': return 'badge-purple';
    case 'info_request': return 'badge-info';
    case 'call_transferred': return 'badge-warning';
    case 'appointment_rescheduled': return 'badge-info';
    case 'appointment_cancelled': return 'badge-danger';
    default: return 'badge-secondary';
  }
}

// ----------------- SUBTAB: CALLS & TRANSCRIPTS -----------------

async function renderCallsTab(container) {
  const res = await fetch(`/api/calls?business_id=${state.currentTenantId}`);
  const calls = await res.json();

  container.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
      <div>
        <h2 style="font-size: 1.8rem; font-weight: 800;">Call Management & Transcripts</h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Review full voice conversation transcripts, recordings, and AI outcomes.</p>
      </div>
      <div style="display: flex; gap: 10px;">
        <input type="text" id="callSearchInput" class="form-control" placeholder="Search caller, phone, keyword..." onkeyup="filterCallsList()">
      </div>
    </div>

    <div class="card">
      <div class="table-container">
        <table id="callsTable">
          <thead>
            <tr>
              <th>Date & Time</th>
              <th>Caller</th>
              <th>Phone</th>
              <th>Duration</th>
              <th>Outcome</th>
              <th>Sentiment</th>
              <th>Summary</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${calls.map(c => `
              <tr>
                <td style="white-space: nowrap;">${new Date(c.created_at).toLocaleDateString()} ${new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                <td><strong>${c.caller_name}</strong></td>
                <td>${c.caller_phone}</td>
                <td>${Math.floor(c.duration / 60)}m ${c.duration % 60}s</td>
                <td><span class="badge ${getOutcomeBadgeClass(c.outcome)}">${c.outcome.replace('_', ' ')}</span></td>
                <td><span class="badge ${c.sentiment === 'positive' ? 'badge-success' : (c.sentiment === 'urgent' ? 'badge-danger' : 'badge-secondary')}">${c.sentiment}</span></td>
                <td style="max-width: 260px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-secondary);">${c.summary}</td>
                <td>
                  <button class="btn btn-primary btn-sm" onclick="viewCallDetails('${c.id}')">
                    <i data-lucide="file-text" style="width: 12px; height: 12px;"></i> Transcript
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

async function viewCallDetails(callId) {
  const res = await fetch(`/api/calls/${callId}`);
  const call = await res.json();

  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'callDetailModal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 640px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h3 style="font-size: 1.3rem;">Call Record: ${call.caller_name}</h3>
          <span class="badge ${getOutcomeBadgeClass(call.outcome)}" style="margin-top: 4px;">${call.outcome.replace('_', ' ').toUpperCase()}</span>
        </div>
        <button class="btn btn-secondary btn-sm" onclick="document.getElementById('callDetailModal').remove()">✕ Close</button>
      </div>

      <div class="card" style="padding: 16px; margin-bottom: 20px; background: rgba(0,0,0,0.3);">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 0.85rem;">
          <div><span style="color: var(--text-muted);">Phone:</span> <strong>${call.caller_phone}</strong></div>
          <div><span style="color: var(--text-muted);">Duration:</span> <strong>${Math.floor(call.duration / 60)}m ${call.duration % 60}s</strong></div>
          <div><span style="color: var(--text-muted);">Sentiment:</span> <strong style="text-transform: capitalize;">${call.sentiment}</strong></div>
          <div><span style="color: var(--text-muted);">Date:</span> <strong>${new Date(call.created_at).toLocaleString()}</strong></div>
        </div>
      </div>

      <h4 style="font-size: 0.95rem; margin-bottom: 10px; color: var(--accent-primary);">Turn-by-Turn Spoken Transcript</h4>
      <div class="chat-history-box" style="background: rgba(0,0,0,0.2); padding: 14px; border-radius: var(--radius-md); max-height: 280px; margin-bottom: 20px;">
        ${call.transcript.map(t => `
          <div class="chat-bubble ${t.speaker === 'ai' ? 'bubble-ai' : 'bubble-user'}">
            <span style="font-size: 0.7rem; font-weight: 700; opacity: 0.7; display: block; margin-bottom: 2px;">${t.speaker === 'ai' ? 'AI Receptionist' : call.caller_name}</span>
            ${t.text}
          </div>
        `).join('')}
      </div>

      <div style="background: rgba(99, 102, 241, 0.1); border-left: 3px solid var(--accent-primary); padding: 12px 16px; border-radius: 4px; font-size: 0.85rem;">
        <strong>AI Action / Summary:</strong> ${call.summary}
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  if (window.lucide) lucide.createIcons();
}

// ----------------- SUBTAB: APPOINTMENTS -----------------

async function renderAppointmentsTab(container) {
  const res = await fetch(`/api/appointments?business_id=${state.currentTenantId}`);
  const apts = await res.json();

  container.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
      <div>
        <h2 style="font-size: 1.8rem; font-weight: 800;">Appointments & Calendar</h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Real-time appointments booked automatically by AI receptionist & staff.</p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="openBookAppointmentModal()">
        <i data-lucide="plus" style="width: 14px; height: 14px;"></i> Book New Appointment
      </button>
    </div>

    <div class="card">
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Date & Time</th>
              <th>Customer Name</th>
              <th>Phone</th>
              <th>Service</th>
              <th>Price</th>
              <th>Status</th>
              <th>Booked By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${apts.map(a => `
              <tr>
                <td><strong>${a.date} at ${a.time}</strong></td>
                <td>${a.customer_name}</td>
                <td>${a.customer_phone}</td>
                <td>${a.service_name}</td>
                <td>$${a.price}</td>
                <td><span class="badge ${a.status === 'confirmed' ? 'badge-success' : 'badge-danger'}">${a.status}</span></td>
                <td><span class="badge badge-purple">${a.booked_by}</span></td>
                <td>
                  <button class="btn btn-secondary btn-sm" onclick="cancelAppointment('${a.id}')">Cancel</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openBookAppointmentModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'bookAptModal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 500px;">
      <h3 style="font-size: 1.3rem; margin-bottom: 20px;">Book New Appointment</h3>
      <form onsubmit="submitNewAppointment(event)">
        <div class="form-group">
          <label class="form-label">Customer Name</label>
          <input type="text" id="new_apt_name" class="form-control" required placeholder="e.g. Jessica Alba">
        </div>
        <div class="form-group">
          <label class="form-label">Phone Number</label>
          <input type="text" id="new_apt_phone" class="form-control" required placeholder="+1 (555) 019-2834">
        </div>
        <div class="form-group">
          <label class="form-label">Date</label>
          <input type="date" id="new_apt_date" class="form-control" required value="${new Date().toISOString().split('T')[0]}">
        </div>
        <div class="form-group">
          <label class="form-label">Time Slot</label>
          <select id="new_apt_time" class="form-control">
            <option value="10:00">10:00 AM</option>
            <option value="11:30">11:30 AM</option>
            <option value="14:00" selected>2:00 PM</option>
            <option value="15:30">3:30 PM</option>
          </select>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('bookAptModal').remove()">Cancel</button>
          <button type="submit" class="btn btn-primary">Confirm & Send SMS</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);
}

async function submitNewAppointment(e) {
  e.preventDefault();
  const name = document.getElementById('new_apt_name').value;
  const phone = document.getElementById('new_apt_phone').value;
  const date = document.getElementById('new_apt_date').value;
  const time = document.getElementById('new_apt_time').value;

  await fetch('/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      business_id: state.currentTenantId,
      customer_name: name,
      customer_phone: phone,
      service_id: "srv_default",
      date: date,
      time: time,
      notes: "Booked via owner dashboard modal"
    })
  });

  document.getElementById('bookAptModal').remove();
  renderDashboardSubTab();
}

async function cancelAppointment(aptId) {
  if (confirm("Are you sure you want to cancel this appointment?")) {
    await fetch(`/api/appointments/${aptId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'cancelled' })
    });
    renderDashboardSubTab();
  }
}

// ----------------- SUBTAB: LEADS & CRM -----------------

async function renderLeadsTab(container) {
  const res = await fetch(`/api/leads?business_id=${state.currentTenantId}`);
  const leads = await res.json();

  const statuses = [
    { key: 'new', label: 'New Inquiries', badge: 'badge-info' },
    { key: 'contacted', label: 'Contacted', badge: 'badge-secondary' },
    { key: 'qualified', label: 'Qualified', badge: 'badge-purple' },
    { key: 'appointment_booked', label: 'Appointment Booked', badge: 'badge-success' },
    { key: 'won', label: 'Won / Customer', badge: 'badge-success' }
  ];

  container.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
      <div>
        <h2 style="font-size: 1.8rem; font-weight: 800;">CRM Lead Pipeline</h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Track caller prospects captured by the AI receptionist through to conversion.</p>
      </div>
    </div>

    <!-- Kanban Board -->
    <div class="kanban-board">
      ${statuses.map(st => {
    const colLeads = leads.filter(l => l.status === st.key);
    return `
          <div class="kanban-col">
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color); padding-bottom: 10px;">
              <strong>${st.label}</strong>
              <span class="badge ${st.badge}">${colLeads.length}</span>
            </div>
            ${colLeads.map(l => `
              <div class="kanban-card" onclick="editLead('${l.id}')">
                <div style="display: flex; justify-content: space-between;">
                  <strong style="font-size: 0.95rem;">${l.name}</strong>
                  <span style="color: var(--success); font-weight: 700; font-size: 0.85rem;">$${l.estimated_value}</span>
                </div>
                <div style="font-size: 0.8rem; color: var(--text-secondary);">${l.phone}</div>
                <div style="font-size: 0.75rem; color: var(--accent-primary);">${l.service_interested || 'General Inquiry'}</div>
                <p style="font-size: 0.75rem; color: var(--text-muted); line-height: 1.3;">${l.notes || ''}</p>
              </div>
            `).join('')}
          </div>
        `;
  }).join('')}
    </div>
  `;
}

function editLead(leadId) {
  alert(`Lead ID ${leadId} selected. You can update status or send a direct SMS message.`);
}

// ----------------- SUBTAB: KNOWLEDGE BASE & RAG -----------------

async function renderKnowledgeTab(container) {
  const res = await fetch(`/api/knowledge?business_id=${state.currentTenantId}`);
  const docs = await res.json();

  container.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
      <div>
        <h2 style="font-size: 1.8rem; font-weight: 800;">Knowledge Base & RAG Ingestion</h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Upload PDFs, FAQs, pricing sheets, and policies for the AI to answer caller questions accurately.</p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="openAddDocModal()">
        <i data-lucide="plus" style="width: 14px; height: 14px;"></i> Add FAQ / Document
      </button>
    </div>

    <!-- Live RAG Q&A Tester Sandbox -->
    <div class="card" style="margin-bottom: 28px; border-color: var(--border-glow);">
      <h3 style="font-size: 1.15rem; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
        <i data-lucide="search" style="color: var(--accent-primary); width: 18px; height: 18px;"></i>
        <span>Live Knowledge Semantic Retrieval Tester</span>
      </h3>
      <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 16px;">Test asking any question to see how the AI retrieves matching knowledge chunks.</p>
      <form onsubmit="testRAGQuery(event)" style="display: flex; gap: 10px;">
        <input type="text" id="ragTestInput" class="form-control" style="flex: 1;" placeholder="e.g. 'What insurance do you accept?' or 'What is your parking policy?'" required>
        <button type="submit" class="btn btn-primary">Search Knowledge Base</button>
      </form>
      <div id="ragResultArea" style="margin-top: 16px; display: none;"></div>
    </div>

    <!-- Documents List -->
    <div class="card">
      <h3 style="font-size: 1.15rem; margin-bottom: 16px;">Active Knowledge Documents</h3>
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Type</th>
              <th>Chunks Count</th>
              <th>Content Snippet</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${docs.map(d => `
              <tr>
                <td><strong>${d.title}</strong></td>
                <td><span class="badge badge-purple">${d.category}</span></td>
                <td><span class="badge badge-info">${d.doc_type}</span></td>
                <td>${d.chunks_count} chunks</td>
                <td style="max-width: 340px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--text-secondary);">${d.content}</td>
                <td>
                  <button class="btn btn-danger btn-sm" onclick="deleteKnowledgeDoc('${d.id}')">Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openAddDocModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'addDocModal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 580px;">
      <h3 style="font-size: 1.3rem; margin-bottom: 20px;">Add Knowledge Document / FAQ</h3>
      <form onsubmit="submitNewKnowledgeDoc(event)">
        <div class="form-group">
          <label class="form-label">Document Title / Question</label>
          <input type="text" id="new_doc_title" class="form-control" required placeholder="e.g. Accepted Health & Dental Insurance Plans">
        </div>
        <div class="form-group">
          <label class="form-label">Category</label>
          <input type="text" id="new_doc_category" class="form-control" value="Insurance & Billing">
        </div>
        <div class="form-group">
          <label class="form-label">Detailed Content & Answers</label>
          <textarea id="new_doc_content" class="form-control" rows="6" required placeholder="Write the exact details, policies, or instructions the AI receptionist should convey to customers..."></textarea>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('addDocModal').remove()">Cancel</button>
          <button type="submit" class="btn btn-primary">Generate Embeddings & Save</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);
}

async function submitNewKnowledgeDoc(e) {
  e.preventDefault();
  const title = document.getElementById('new_doc_title').value;
  const category = document.getElementById('new_doc_category').value;
  const content = document.getElementById('new_doc_content').value;

  await fetch('/api/knowledge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      business_id: state.currentTenantId,
      title: title,
      category: category,
      doc_type: "FAQ",
      content: content
    })
  });

  document.getElementById('addDocModal').remove();
  renderDashboardSubTab();
}

async function deleteKnowledgeDoc(docId) {
  if (confirm("Delete this document from knowledge base?")) {
    await fetch(`/api/knowledge/${docId}`, { method: 'DELETE' });
    renderDashboardSubTab();
  }
}

async function testRAGQuery(e) {
  e.preventDefault();
  const query = document.getElementById('ragTestInput').value;

  const res = await fetch('/api/knowledge/test-query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      business_id: state.currentTenantId,
      query: query
    })
  });
  const data = await res.json();
  const resultArea = document.getElementById('ragResultArea');
  resultArea.style.display = 'block';

  if (data.matches.length === 0) {
    resultArea.innerHTML = `<div style="padding: 12px; background: rgba(239, 68, 68, 0.1); border-radius: 6px; color: #f87171;">No matching knowledge found. AI will use friendly fallback message.</div>`;
  } else {
    resultArea.innerHTML = `
      <div style="padding: 14px; background: rgba(16, 185, 129, 0.1); border-left: 3px solid var(--success); border-radius: 6px;">
        <strong style="color: #34d399;">Top Semantic Match Found:</strong>
        <p style="margin-top: 6px; font-size: 0.9rem; color: #fff;">${data.matches[0].content}</p>
      </div>
    `;
  }
}

// ----------------- SUBTAB: RECEPTIONIST STUDIO -----------------

async function renderReceptionistStudioTab(container) {
  const res = await fetch(`/api/receptionist/${state.currentTenantId}`);
  const data = await res.json();
  const rec = data.config;

  container.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
      <div>
        <h2 style="font-size: 1.8rem; font-weight: 800;">AI Receptionist Studio</h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Tune the voice, personality, custom greeting, and safety guardrails.</p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="saveReceptionistConfig()">
        <i data-lucide="save" style="width: 14px; height: 14px;"></i> Save Changes
      </button>
    </div>

    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
      <!-- Config Form -->
      <div class="card">
        <h3 style="font-size: 1.2rem; margin-bottom: 20px;">Voice & Identity Settings</h3>
        <div class="form-group">
          <label class="form-label">AI Receptionist Spoken Name</label>
          <input type="text" id="rec_name" class="form-control" value="${rec.name}">
        </div>

        <div class="form-group">
          <label class="form-label">Personality Tone</label>
          <select id="rec_personality" class="form-control">
            <option value="professional" ${rec.personality === 'professional' ? 'selected' : ''}>Professional & Crisp</option>
            <option value="friendly" ${rec.personality === 'friendly' ? 'selected' : ''}>Friendly & Warm</option>
            <option value="warm" ${rec.personality === 'warm' ? 'selected' : ''}>Empathetic & Caring</option>
            <option value="luxury" ${rec.personality === 'luxury' ? 'selected' : ''}>Luxury & Sophisticated</option>
            <option value="casual" ${rec.personality === 'casual' ? 'selected' : ''}>Casual & Modern</option>
            <option value="medical_professional" ${rec.personality === 'medical_professional' ? 'selected' : ''}>Clinical Medical Assistant</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Neural Speech Voice</label>
          <select id="rec_voice" class="form-control">
            <option value="en-US-JennyNeural" ${rec.voice_id === 'en-US-JennyNeural' ? 'selected' : ''}>Jenny (Female - Warm & Natural)</option>
            <option value="en-US-GuyNeural" ${rec.voice_id === 'en-US-GuyNeural' ? 'selected' : ''}>Guy (Male - Confident & Professional)</option>
            <option value="en-US-AriaNeural" ${rec.voice_id === 'en-US-AriaNeural' ? 'selected' : ''}>Aria (Female - Clinical & Clear)</option>
            <option value="en-GB-SoniaNeural" ${rec.voice_id === 'en-GB-SoniaNeural' ? 'selected' : ''}>Sonia (Female - British Luxury)</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Custom Spoken Greeting</label>
          <textarea id="rec_greeting" class="form-control" rows="3">${rec.greeting}</textarea>
        </div>

        <div class="form-group">
          <label class="form-label">Emergency Call Transfer Phone</label>
          <input type="text" id="rec_transfer" class="form-control" value="${rec.transfer_phone}">
        </div>
      </div>

      <!-- Dynamic Generated Prompt Viewer -->
      <div class="card">
        <h3 style="font-size: 1.2rem; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
          <i data-lucide="cpu" style="color: var(--accent-primary); width: 18px; height: 18px;"></i>
          <span>Live Generated System Prompt</span>
        </h3>
        <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: 16px;">This prompt is dynamically updated in real-time with your business hours, services, and policies.</p>
        <div style="background: rgba(0, 0, 0, 0.4); border-radius: var(--radius-md); padding: 16px; font-family: monospace; font-size: 0.8rem; line-height: 1.5; color: #a78bfa; height: 420px; overflow-y: auto; white-space: pre-wrap;">
${data.system_prompt}
        </div>
      </div>
    </div>
  `;
}

async function saveReceptionistConfig() {
  const name = document.getElementById('rec_name').value;
  const personality = document.getElementById('rec_personality').value;
  const voice_id = document.getElementById('rec_voice').value;
  const greeting = document.getElementById('rec_greeting').value;
  const transfer_phone = document.getElementById('rec_transfer').value;

  await fetch(`/api/receptionist/${state.currentTenantId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: name,
      personality: personality,
      voice_id: voice_id,
      greeting: greeting,
      transfer_phone: transfer_phone
    })
  });

  alert("AI Receptionist configuration successfully saved!");
  renderDashboardSubTab();
}

// ----------------- SUBTAB: SMS AUTOMATION -----------------

async function renderSMSTab(container) {
  const res = await fetch(`/api/sms?business_id=${state.currentTenantId}`);
  const messages = await res.json();

  container.innerHTML = `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
      <div>
        <h2 style="font-size: 1.8rem; font-weight: 800;">SMS Automation & Reminders</h2>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Automated booking confirmations, 24h reminders, and manual broadcasts.</p>
      </div>
      <button class="btn btn-primary btn-sm" onclick="openSendSMSModal()">
        <i data-lucide="send" style="width: 14px; height: 14px;"></i> Send Manual SMS
      </button>
    </div>

    <!-- Active Triggers -->
    <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; margin-bottom: 28px;">
      <div class="card">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong>Instant Booking SMS</strong>
          <span class="badge badge-success">Active</span>
        </div>
        <p style="font-size: 0.85rem; color: var(--text-secondary);">Sent immediately upon call completion when an appointment is booked.</p>
      </div>
      <div class="card">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong>24-Hour Reminder SMS</strong>
          <span class="badge badge-success">Active</span>
        </div>
        <p style="font-size: 0.85rem; color: var(--text-secondary);">Sent 24 hours prior to appointment to minimize no-shows.</p>
      </div>
      <div class="card">
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
          <strong>2-Hour Reminder SMS</strong>
          <span class="badge badge-success">Active</span>
        </div>
        <p style="font-size: 0.85rem; color: var(--text-secondary);">Final reminder sent 2 hours before scheduled slot.</p>
      </div>
    </div>

    <!-- SMS Dispatch Log -->
    <div class="card">
      <h3 style="font-size: 1.15rem; margin-bottom: 16px;">SMS Dispatch Log</h3>
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Recipient</th>
              <th>Customer</th>
              <th>Type</th>
              <th>Status</th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>
            ${messages.map(m => `
              <tr>
                <td>${new Date(m.sent_at).toLocaleTimeString()}</td>
                <td><strong>${m.recipient_phone}</strong></td>
                <td>${m.customer_name}</td>
                <td><span class="badge badge-purple">${m.type}</span></td>
                <td><span class="badge badge-success">${m.status}</span></td>
                <td style="font-size: 0.85rem; color: var(--text-secondary);">${m.message}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openSendSMSModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'sendSMSModal';
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 500px;">
      <h3 style="font-size: 1.3rem; margin-bottom: 20px;">Send Manual SMS</h3>
      <form onsubmit="submitManualSMS(event)">
        <div class="form-group">
          <label class="form-label">Recipient Phone Number</label>
          <input type="text" id="sms_phone" class="form-control" required placeholder="+1 (555) 019-2834">
        </div>
        <div class="form-group">
          <label class="form-label">Customer Name</label>
          <input type="text" id="sms_name" class="form-control" required placeholder="Jessica Miller">
        </div>
        <div class="form-group">
          <label class="form-label">Message</label>
          <textarea id="sms_msg" class="form-control" rows="4" required placeholder="Hi Jessica, following up regarding your appointment tomorrow..."></textarea>
        </div>
        <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('sendSMSModal').remove()">Cancel</button>
          <button type="submit" class="btn btn-primary">Send SMS Now</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);
}

async function submitManualSMS(e) {
  e.preventDefault();
  const phone = document.getElementById('sms_phone').value;
  const name = document.getElementById('sms_name').value;
  const msg = document.getElementById('sms_msg').value;

  await fetch('/api/sms/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      business_id: state.currentTenantId,
      recipient_phone: phone,
      customer_name: name,
      message: msg,
      type: "manual_broadcast"
    })
  });

  document.getElementById('sendSMSModal').remove();
  renderDashboardSubTab();
}

// ----------------- SUBTAB: ROI ANALYTICS -----------------

async function renderAnalyticsTab(container) {
  const res = await fetch(`/api/analytics/${state.currentTenantId}`);
  const analytics = await res.json();
  const m = analytics.metrics;

  container.innerHTML = `
    <div style="margin-bottom: 24px;">
      <h2 style="font-size: 1.8rem; font-weight: 800;">ROI & Business Analytics</h2>
      <p style="color: var(--text-secondary); font-size: 0.9rem;">Comprehensive financial attribution and conversion metrics.</p>
    </div>

    <div class="stat-grid">
      <div class="card stat-card">
        <span class="stat-label">Estimated Revenue Generated</span>
        <div class="stat-value text-gradient">$${m.estimated_revenue_generated.toLocaleString()}</div>
        <span style="font-size: 0.8rem; color: var(--text-secondary);">${m.appointments_booked} appointments × $${m.avg_customer_value} avg</span>
      </div>
      <div class="card stat-card">
        <span class="stat-label">Missed Calls Recovered</span>
        <div class="stat-value">${m.missed_calls_recovered}</div>
        <span class="badge badge-success">Saved from Voicemail</span>
      </div>
      <div class="card stat-card">
        <span class="stat-label">AI Conversion Rate</span>
        <div class="stat-value">${m.conversion_rate_percent}%</div>
        <span class="badge badge-purple">Industry Benchmark: 18%</span>
      </div>
      <div class="card stat-card">
        <span class="stat-label">Voice Minutes Used</span>
        <div class="stat-value">${m.ai_minutes_used} / ${m.ai_minutes_limit}</div>
        <span class="badge badge-info">Growth Plan</span>
      </div>
    </div>

    <div class="card" style="margin-top: 24px; padding: 32px;">
      <h3 style="font-size: 1.2rem; margin-bottom: 12px;">Financial Comparison: VocaFlow AI vs. Full-Time Receptionist</h3>
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 20px;">
        <div style="background: rgba(239, 68, 68, 0.08); border: 1px solid rgba(239, 68, 68, 0.2); padding: 20px; border-radius: var(--radius-md);">
          <h4 style="color: #f87171; margin-bottom: 10px;">Human Front Desk Staff</h4>
          <div style="font-size: 1.8rem; font-weight: 800; margin-bottom: 12px;">$4,200 / month</div>
          <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.4;">Only available 8 hrs/day, 5 days/wk. Cannot answer multiple simultaneous calls during peak hours.</p>
        </div>
        <div style="background: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.2); padding: 20px; border-radius: var(--radius-md);">
          <h4 style="color: #34d399; margin-bottom: 10px;">VocaFlow AI Voice System</h4>
          <div style="font-size: 1.8rem; font-weight: 800; margin-bottom: 12px;">$149 / month</div>
          <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.4;">Available 24/7/365 with unlimited concurrent line capacity and instant calendar booking. Saves 96% cost.</p>
        </div>
      </div>
    </div>
  `;
}

// ----------------- SUBTAB: BILLING & PLANS -----------------

async function renderBillingTab(container) {
  const [plansRes, bizRes] = await Promise.all([
    fetch('/api/billing/plans'),
    fetch(`/api/businesses/${state.currentTenantId}`)
  ]);
  const plans = await plansRes.json();
  const bizData = await bizRes.json();
  const biz = bizData.business;

  container.innerHTML = `
    <div style="margin-bottom: 24px;">
      <h2 style="font-size: 1.8rem; font-weight: 800;">Billing & Subscriptions</h2>
      <p style="color: var(--text-secondary); font-size: 0.9rem;">Manage your subscription plan, voice minute limits, and Stripe payment methods.</p>
    </div>

    <!-- Current Plan Status Card -->
    <div class="card" style="margin-bottom: 32px; border-color: var(--accent-primary);">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div>
          <span class="badge badge-purple" style="margin-bottom: 8px;">Active Subscription</span>
          <h3 style="font-size: 1.6rem; text-transform: capitalize;">${biz.plan} Plan</h3>
          <p style="color: var(--text-secondary); font-size: 0.9rem; margin-top: 4px;">Next billing cycle renews in 24 days via Stripe.</p>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 1.8rem; font-weight: 800;">$${biz.plan === 'starter' ? '49' : (biz.plan === 'growth' ? '149' : '299')} <span style="font-size: 0.9rem; color: var(--text-muted);">/ mo</span></div>
          <span class="badge badge-success">Auto-Renew Enabled</span>
        </div>
      </div>

      <!-- Minutes Progress Bar -->
      <div style="margin-top: 24px;">
        <div style="display: flex; justify-content: space-between; font-size: 0.85rem; margin-bottom: 6px;">
          <span>AI Minutes Used:</span>
          <strong>${biz.ai_minutes_used} / ${biz.ai_minutes_limit} mins (${Math.round((biz.ai_minutes_used / biz.ai_minutes_limit) * 100)}%)</strong>
        </div>
        <div style="height: 8px; background: rgba(255,255,255,0.1); border-radius: 4px; overflow: hidden;">
          <div style="width: ${(biz.ai_minutes_used / biz.ai_minutes_limit) * 100}%; height: 100%; background: var(--accent-gradient);"></div>
        </div>
      </div>
    </div>

    <!-- Switch Plans -->
    <h3 style="font-size: 1.3rem; margin-bottom: 20px;">Available Plans</h3>
    <div class="pricing-grid" style="margin-top: 0;">
      ${plans.map(p => `
        <div class="pricing-card ${p.id === biz.plan ? 'popular' : ''}">
          ${p.id === biz.plan ? '<div class="badge badge-purple" style="position: absolute; top: -12px; right: 24px;">Current Plan</div>' : ''}
          <h3 style="font-size: 1.4rem;">${p.name}</h3>
          <div style="font-size: 2.4rem; font-weight: 800; margin: 16px 0;">$${p.price} <span style="font-size: 0.9rem; color: var(--text-muted);">/ mo</span></div>
          <button class="btn ${p.id === biz.plan ? 'btn-secondary' : 'btn-primary'}" style="width: 100%; margin-bottom: 20px;" onclick="upgradeSubscription('${p.id}')">
            ${p.id === biz.plan ? 'Active Plan' : `Upgrade to ${p.name}`}
          </button>
          <ul style="list-style: none; display: flex; flex-direction: column; gap: 10px; font-size: 0.85rem; color: var(--text-secondary);">
            ${p.features.map(f => `<li style="display: flex; gap: 8px;"><i data-lucide="check" style="color: var(--success); width: 14px; height: 14px;"></i> ${f}</li>`).join('')}
          </ul>
        </div>
      `).join('')}
    </div>
  `;
}

async function upgradeSubscription(planId) {
  const res = await fetch('/api/billing/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      business_id: state.currentTenantId,
      plan_id: planId
    })
  });
  const data = await res.json();
  alert(data.message);
  await fetchTenantDetails(state.currentTenantId);
  renderDashboardSubTab();
}

// ----------------- SUBTAB: SETTINGS -----------------

function renderSettingsTab(container) {
  const biz = state.currentBusiness || {};

  container.innerHTML = `
    <div style="margin-bottom: 24px;">
      <h2 style="font-size: 1.8rem; font-weight: 800;">Business & Account Settings</h2>
      <p style="color: var(--text-secondary); font-size: 0.9rem;">Telephony phone forwarding numbers, webhook URLs, and user credentials.</p>
    </div>

    <div class="card" style="max-width: 680px;">
      <div class="form-group">
        <label class="form-label">Business Name</label>
        <input type="text" class="form-control" value="${biz.name}">
      </div>
      <div class="form-group">
        <label class="form-label">Dedicated AI Phone Number</label>
        <input type="text" class="form-control" value="${biz.phone}" readonly>
      </div>
      <div class="form-group">
        <label class="form-label">Twilio Webhook URL (For Inbound Voice)</label>
        <input type="text" class="form-control" value="https://api.vocaflow.ai/api/telephony/incoming?biz=${state.currentTenantId}" readonly style="font-family: monospace; color: #a78bfa;">
      </div>
      <div class="form-group">
        <label class="form-label">Connected Calendar</label>
        <input type="text" class="form-control" value="Google Calendar (Live 2-Way Sync)" readonly>
      </div>
    </div>
  `;
}

// ================= 4. SUPER ADMIN PORTAL =================

async function renderAdminPortal(container) {
  const [metricsRes, bizRes] = await Promise.all([
    fetch('/api/admin/metrics'),
    fetch('/api/admin/businesses')
  ]);
  const m = await metricsRes.json();
  const businesses = await bizRes.json();

  container.innerHTML = `
    <div style="margin-bottom: 28px; display: flex; justify-content: space-between; align-items: center;">
      <div>
        <div class="badge badge-danger" style="margin-bottom: 8px;">Super Admin Control Center</div>
        <h1 style="font-size: 2.2rem; font-weight: 800;">Platform Administration</h1>
        <p style="color: var(--text-secondary); font-size: 0.9rem;">Platform-wide multi-tenant metrics, MRR, minute capacity, and tenant accounts.</p>
      </div>
      <span class="badge badge-success">All Services Operational</span>
    </div>

    <!-- Admin KPI Grid -->
    <div class="stat-grid">
      <div class="card stat-card">
        <span class="stat-label">Total Monthly Recurring Revenue (MRR)</span>
        <div class="stat-value text-gradient">$${m.total_mrr.toLocaleString()}</div>
        <span class="badge badge-success">+24% MoM</span>
      </div>
      <div class="card stat-card">
        <span class="stat-label">Total Tenant Businesses</span>
        <div class="stat-value">${m.total_businesses}</div>
        <span class="badge badge-purple">13 Industries</span>
      </div>
      <div class="card stat-card">
        <span class="stat-label">Total AI Minutes Processed</span>
        <div class="stat-value">${m.total_minutes_processed.toLocaleString()} mins</div>
        <span class="badge badge-info">High Uptime (99.98%)</span>
      </div>
      <div class="card stat-card">
        <span class="stat-label">Total Handled Calls</span>
        <div class="stat-value">${m.total_calls_handled.toLocaleString()}</div>
        <span class="badge badge-success">Zero Dropoffs</span>
      </div>
    </div>

    <!-- Tenant Businesses Table -->
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px;">
        <h3 style="font-size: 1.2rem;">All Tenant Businesses</h3>
      </div>
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Business Name</th>
              <th>Category</th>
              <th>Owner Email</th>
              <th>Phone</th>
              <th>Plan</th>
              <th>Minutes Used</th>
              <th>Total Calls</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${businesses.map(b => `
              <tr>
                <td><strong>${b.name}</strong></td>
                <td><span class="badge badge-purple">${b.category}</span></td>
                <td style="color: var(--text-secondary);">${b.owner_email}</td>
                <td>${b.phone}</td>
                <td><span class="badge badge-info">${b.plan.toUpperCase()}</span></td>
                <td>${b.ai_minutes_used} / ${b.ai_minutes_limit}</td>
                <td>${b.calls_count + 12}</td>
                <td><span class="badge badge-success">${b.status}</span></td>
                <td>
                  <button class="btn btn-primary btn-sm" onclick="impersonateTenant('${b.id}')">
                    <i data-lucide="log-in" style="width: 12px; height: 12px;"></i> Manage
                  </button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function impersonateTenant(bizId) {
  state.currentTenantId = bizId;
  state.currentRole = 'business_owner';
  document.getElementById('currentRoleText').textContent = 'Owner';
  fetchTenantDetails(bizId).then(() => {
    populateTenantDropdown();
    navigateTo('dashboard', 'overview');
  });
}

// ================= 5. LIVE VOICE CALL SIMULATOR CONTROLLER =================

let activeAudioPlayer = null;

function openDemoCallModal(initialPrompt = null) {
  const modal = document.getElementById('demoModal');
  if (!modal) return;

  const biz = state.currentBusiness || { name: "Apex Dentistry", category: "Dental Clinic" };
  const rec = state.currentReceptionist || { name: "Sarah" };

  document.getElementById('modalReceptionistTitle').textContent = `${rec.name} · AI Receptionist`;
  document.getElementById('modalBizCategory').textContent = `${biz.name} (${biz.category})`;

  state.conversationHistory = [];
  const greeting = rec.greeting || `Thank you for calling ${biz.name}. This is ${rec.name}, your AI receptionist. How can I assist you today?`;

  state.conversationHistory.push({ speaker: 'ai', text: greeting });
  renderModalChat();

  modal.style.display = 'flex';
  state.isCallInProgress = true;

  // Speak greeting using Web Speech synthesis or Edge-TTS
  speakTextToUser(greeting, rec.voice_id);

  if (initialPrompt) {
    setTimeout(() => {
      document.getElementById('callerInput').value = initialPrompt;
      sendCallMessage(initialPrompt);
    }, 1200);
  }
}

function closeDemoCallModal() {
  const modal = document.getElementById('demoModal');
  if (modal) modal.style.display = 'none';
  state.isCallInProgress = false;
  stopWaveformAnimation();
  if (activeAudioPlayer) activeAudioPlayer.pause();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function renderModalChat() {
  const box = document.getElementById('modalChatHistory');
  if (!box) return;

  box.innerHTML = state.conversationHistory.map(turn => `
    <div class="chat-bubble ${turn.speaker === 'ai' ? 'bubble-ai' : 'bubble-user'}">
      <span style="font-size: 0.7rem; font-weight: 700; opacity: 0.7; display: block; margin-bottom: 2px;">
        ${turn.speaker === 'ai' ? (state.currentReceptionist ? state.currentReceptionist.name : 'AI Receptionist') : 'You'}
      </span>
      ${turn.text}
    </div>
  `).join('');

  box.scrollTop = box.scrollHeight;
}

async function handleCallSubmit(e) {
  e.preventDefault();
  const input = document.getElementById('callerInput');
  const msg = input.value.trim();
  if (!msg) return;
  input.value = '';
  await sendCallMessage(msg);
}

function sendQuickPrompt(text) {
  sendCallMessage(text);
}

async function sendCallMessage(messageText) {
  state.conversationHistory.push({ speaker: 'user', text: messageText });
  renderModalChat();

  const status = document.getElementById('callStatusIndicator');
  if (status) status.textContent = '● AI is listening and formulating response...';
  startWaveformAnimation();

  try {
    const res = await fetch('/api/calls/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        business_id: state.currentTenantId,
        customer_name: "Live Prospect Caller",
        customer_phone: "+1 (555) 019-2834",
        message: messageText,
        conversation_history: state.conversationHistory
      })
    });
    const result = await res.json();

    state.conversationHistory.push({ speaker: 'ai', text: result.reply_text });
    renderModalChat();

    if (status) {
      status.textContent = `● AI Spoke · Outcome: ${result.outcome.replace('_', ' ').toUpperCase()}`;
    }

    // Play speech
    if (result.audio_url) {
      playAudioFromURL(result.audio_url);
    } else {
      speakTextToUser(result.reply_text, state.currentReceptionist ? state.currentReceptionist.voice_id : null);
    }

  } catch (err) {
    console.error('Call simulate error:', err);
    stopWaveformAnimation();
  }
}

function playAudioFromURL(url) {
  const audio = document.getElementById('globalAudioPlayer');
  if (!audio) return;
  activeAudioPlayer = audio;
  audio.src = url;
  audio.play().then(() => {
    startWaveformAnimation();
    audio.onended = () => stopWaveformAnimation();
  }).catch(() => {
    // Fallback to Web Speech API
    stopWaveformAnimation();
  });
}

function speakTextToUser(text, voiceId = null) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.0;
  utterance.pitch = 1.0;

  startWaveformAnimation();
  utterance.onend = () => stopWaveformAnimation();
  utterance.onerror = () => stopWaveformAnimation();

  window.speechSynthesis.speak(utterance);
}

function startWaveformAnimation() {
  const bars = document.querySelectorAll('#modalWaveform .waveform-bar');
  bars.forEach(b => b.classList.add('active'));
}

function stopWaveformAnimation() {
  const bars = document.querySelectorAll('#modalWaveform .waveform-bar');
  bars.forEach(b => b.classList.remove('active'));
}

// Microphone Speech-to-Text
function toggleMicrophoneRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    alert("Speech recognition is not supported in this browser. You can type directly in the input.");
    return;
  }

  const micBtn = document.getElementById('micBtn');
  const input = document.getElementById('callerInput');

  if (state.isRecording) {
    state.isRecording = false;
    if (micBtn) micBtn.style.background = 'rgba(255, 255, 255, 0.05)';
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;

  state.isRecording = true;
  if (micBtn) micBtn.style.background = 'var(--danger)';

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    input.value = transcript;
    state.isRecording = false;
    if (micBtn) micBtn.style.background = 'rgba(255, 255, 255, 0.05)';
    sendCallMessage(transcript);
  };

  recognition.onerror = () => {
    state.isRecording = false;
    if (micBtn) micBtn.style.background = 'rgba(255, 255, 255, 0.05)';
  };

  recognition.start();
}

function setupEventListeners() {
  // Global shortcuts or click handlers
}
